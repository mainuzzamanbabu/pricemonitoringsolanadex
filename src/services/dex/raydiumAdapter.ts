import { Connection, PublicKey } from "@solana/web3.js";
import { DexAdapter, WsPriceCb } from "../types";
import { PoolMeta } from "../poolRegistry";
import {
  LIQUIDITY_STATE_LAYOUT_V4,
  LiquidityPoolKeysV4,
} from "@raydium-io/raydium-sdk";
import { getMint, AccountLayout } from "@solana/spl-token";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { "user-agent": "arb-bot/1.0 (+https://example.local)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

async function resolveRaydiumPoolId(baseMint: string, quoteMint: string) {
  const q = (a: string, b: string) =>
    `https://api-v3.raydium.io/pools?mint1=${a}&mint2=${b}`;
  for (const [a, b] of [
    [baseMint, quoteMint],
    [quoteMint, baseMint],
  ] as const) {
    try {
      const j = await fetchJson<any>(q(a, b));
      const first = j?.data?.[0];
      if (first?.id) return String(first.id);
    } catch {}
  }
  return null;
}

async function getRaydiumPoolKeys(
  conn: Connection,
  poolId: PublicKey
): Promise<LiquidityPoolKeysV4> {
  const info = await conn.getAccountInfo(poolId);
  if (!info?.data) throw new Error("Raydium: pool account not found");

  const state = LIQUIDITY_STATE_LAYOUT_V4.decode(info.data);
  return {
    id: poolId,
    baseMint: state.baseMint,
    quoteMint: state.quoteMint,
    baseVault: state.baseVault,
    quoteVault: state.quoteVault,
    lpMint: state.lpMint,
    marketId: state.marketId,
    marketProgramId: state.marketProgramId,
    openOrders: state.openOrders,
    targetOrders: state.targetOrders,
    withdrawQueue: state.withdrawQueue,
    lpVault: state.lpVault,
    version: 4,
    programId: info.owner,
    lookupTableAccount: PublicKey.default,
  } as any;
}

export class RaydiumAdapter implements DexAdapter {
  constructor(private conn: Connection) {}

  async subscribePool(meta: PoolMeta, onPrice: WsPriceCb) {
    let poolId: string;

    if (meta.pool === "auto") {
      const id = await resolveRaydiumPoolId(meta.baseMint, meta.quoteMint);
      if (!id) {
        console.warn(`  Raydium: could not resolve pool id for ${meta.pair}`);
        return () => {};
      }
      poolId = id;
    } else {
      poolId = meta.pool;
    }

    const poolPk = new PublicKey(poolId);
    const keys = await getRaydiumPoolKeys(this.conn, poolPk);

    const [baseMintAcc, quoteMintAcc] = await Promise.all([
      getMint(this.conn, keys.baseMint),
      getMint(this.conn, keys.quoteMint),
    ]);
    const baseDecimals = baseMintAcc.decimals;
    const quoteDecimals = quoteMintAcc.decimals;

    // Seed balances once via HTTP using AccountLayout (like the working reference)
    const [b0, q0] = await Promise.all([
      this.conn.getAccountInfo(keys.baseVault, "processed"),
      this.conn.getAccountInfo(keys.quoteVault, "processed"),
    ]);

    let baseRaw = b0?.data
      ? (AccountLayout.decode(b0.data).amount as any)
      : { toString: () => "0" };
    let quoteRaw = q0?.data
      ? (AccountLayout.decode(q0.data).amount as any)
      : { toString: () => "0" };

    const compute = () => {
      const base = Number(BigInt(baseRaw.toString())) / 10 ** baseDecimals;
      const quote = Number(BigInt(quoteRaw.toString())) / 10 ** quoteDecimals;
      return base > 0 ? quote / base : 0;
    };

    const initialPrice = compute();
    if (initialPrice > 0) {
      console.log(
        `🟢 Raydium initial price for ${meta.pair}: ${initialPrice} (slot ${
          b0?.context?.slot || 0
        })`
      );
      onPrice({
        pair: meta.pair,
        dex: "raydium",
        price: initialPrice,
        slot: b0?.context?.slot || 0,
        eventLatencyMs: -1,
        slotGap: 0,
      });
    }

    console.log(
      `🔵 Raydium WebSocket-only mode for ${meta.pair} (parsing raw account data)`
    );

    let lastLoggedPrice = initialPrice;
    let lastUpdateTime = Date.now();

    // Subscribe to both vaults; recompute from in-memory pair (no HTTP in hot path)
    const baseSubId = this.conn.onAccountChange(
      keys.baseVault,
      (acc) => {
        if (!acc?.data) return;
        baseRaw = AccountLayout.decode(acc.data).amount as any;
        lastUpdateTime = Date.now(); // Mark as alive
        const p = compute();
        if (p > 0) {
          // Check if price actually changed before logging
          const priceChanged = Math.abs(p - lastLoggedPrice) > 0.000001;
          if (priceChanged) {
            lastLoggedPrice = p;
            console.log(
              `🔄 Raydium [base] price changed for ${meta.pair}: ${p.toFixed(
                6
              )}`
            );
          }

          onPrice({
            pair: meta.pair,
            dex: "raydium",
            price: p,
            slot: 0,
            eventLatencyMs: 0,
            slotGap: 0,
          });
        }
      },
      "processed"
    );

    const quoteSubId = this.conn.onAccountChange(
      keys.quoteVault,
      (acc) => {
        if (!acc?.data) return;
        quoteRaw = AccountLayout.decode(acc.data).amount as any;
        lastUpdateTime = Date.now(); // Mark as alive
        const p = compute();
        if (p > 0) {
          // Check if price actually changed before logging
          const priceChanged = Math.abs(p - lastLoggedPrice) > 0.000001;
          if (priceChanged) {
            lastLoggedPrice = p;
            console.log(
              `🔄 Raydium [quote] price changed for ${meta.pair}: ${p.toFixed(
                6
              )}`
            );
          }

          onPrice({
            pair: meta.pair,
            dex: "raydium",
            price: p,
            slot: 0,
            eventLatencyMs: 0,
            slotGap: 0,
          });
        }
      },
      "processed"
    );

    // Heartbeat: Poll every 5 seconds if no WS updates (ensures we catch price changes)
    const heartbeatInterval = setInterval(async () => {
      const timeSinceUpdate = Date.now() - lastUpdateTime;

      // If no WS update in 5 seconds, fetch fresh data
      if (timeSinceUpdate > 5000) {
        try {
          const [bFresh, qFresh] = await Promise.all([
            this.conn.getAccountInfo(keys.baseVault, "processed"),
            this.conn.getAccountInfo(keys.quoteVault, "processed"),
          ]);

          if (bFresh?.data) {
            baseRaw = AccountLayout.decode(bFresh.data).amount as any;
          }
          if (qFresh?.data) {
            quoteRaw = AccountLayout.decode(qFresh.data).amount as any;
          }

          const p = compute();
          if (p > 0) {
            lastUpdateTime = Date.now();
            const priceChanged = Math.abs(p - lastLoggedPrice) > 0.000001;
            if (priceChanged) {
              lastLoggedPrice = p;
              console.log(
                `🔄 Raydium [heartbeat] price changed for ${
                  meta.pair
                }: ${p.toFixed(6)}`
              );
            }

            onPrice({
              pair: meta.pair,
              dex: "raydium",
              price: p,
              slot: 0,
              eventLatencyMs: 0,
              slotGap: 0,
            });
          }
        } catch (err) {
          console.error(`❌ Raydium heartbeat error:`, err);
        }
      }
    }, 5000); // Check every 5 seconds

    return () => {
      clearInterval(heartbeatInterval);
      this.conn.removeAccountChangeListener(baseSubId);
      this.conn.removeAccountChangeListener(quoteSubId);
    };
  }
}
