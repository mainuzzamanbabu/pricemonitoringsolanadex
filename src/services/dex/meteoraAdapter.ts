import { Connection, PublicKey } from "@solana/web3.js";
import { DexAdapter, WsPriceCb } from "../types";
import { PoolMeta } from "../poolRegistry";
import { getMint } from "@solana/spl-token";

const METEORA_API = "https://dlmm-api.meteora.ag";

function readSplAmountLE(buf: Buffer): bigint {
  if (buf.length < 72) return 0n;
  return buf.readBigUInt64LE(64);
}

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "arb-bot/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<T>;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

interface MeteoraPoolInfo {
  address: string;
  reserveX: string;
  reserveY: string;
  mintX: string;
  mintY: string;
  name: string;
}

async function resolveMeteoraPoolInfo(
  baseMint: string,
  quoteMint: string
): Promise<MeteoraPoolInfo | null> {
  try {
    console.log(`   Meteora: Looking for pool ${baseMint} / ${quoteMint}`);
    const url = `${METEORA_API}/pair/all_by_groups`;
    const data: any = await fetchJson(url);
    console.log(`   Meteora: Got ${data?.groups?.length || 0} groups`);
    if (!data?.groups) return null;
    for (const group of data.groups) {
      if (!group.pairs) continue;
      for (const pair of group.pairs) {
        const mintX = pair.mint_x;
        const mintY = pair.mint_y;
        if (
          (mintX === baseMint && mintY === quoteMint) ||
          (mintX === quoteMint && mintY === baseMint)
        ) {
          console.log(`   Found Meteora pool: ${pair.name}`);
          return {
            address: pair.address,
            reserveX: pair.reserve_x,
            reserveY: pair.reserve_y,
            mintX,
            mintY,
            name: pair.name,
          };
        }
      }
    }
    console.log(`   Meteora: No matching pool found`);
    return null;
  } catch (err) {
    console.warn("Meteora API error:", err);
    return null;
  }
}

export class MeteoraAdapter implements DexAdapter {
  constructor(private conn: Connection) {}

  async subscribePool(meta: PoolMeta, onPrice: WsPriceCb) {
    // For SOL/USDC, use known pool instead of API lookup
    const knownPools: Record<string, MeteoraPoolInfo> = {
      ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq: {
        address: "ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq",
        reserveX: "BLVjPTz5LVfFw2GsgGYMF2u8WdF7bxY9WqPVfQcDmgzP",
        reserveY: "ArwHJGCcwEUMx3NPEcQfKNX8DqAFCVUfWGPfqhqJMaBW",
        mintX: "So11111111111111111111111111111111111111112",
        mintY: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        name: "SOL-USDC",
      },
    };

    const poolInfo =
      knownPools[meta.pool] ||
      (meta.pool === "auto"
        ? await resolveMeteoraPoolInfo(meta.baseMint, meta.quoteMint)
        : null);
    if (!poolInfo) {
      console.warn(`  Meteora: could not resolve pool for ${meta.pair}`);
      return () => {};
    }

    console.log(`🟢 Meteora pool ${meta.pair}: ${poolInfo.name}`);

    const reserveXPk = new PublicKey(poolInfo.reserveX);
    const reserveYPk = new PublicKey(poolInfo.reserveY);
    const [mintX, mintY] = await Promise.all([
      getMint(this.conn, new PublicKey(poolInfo.mintX)),
      getMint(this.conn, new PublicKey(poolInfo.mintY)),
    ]);
    const xIsBase = poolInfo.mintX === meta.baseMint;

    const [reserveXAcc, reserveYAcc] = await Promise.all([
      this.conn.getAccountInfo(reserveXPk),
      this.conn.getAccountInfo(reserveYPk),
    ]);
    let balanceX = reserveXAcc?.data
      ? Number(readSplAmountLE(reserveXAcc.data)) / 10 ** mintX.decimals
      : 0;
    let balanceY = reserveYAcc?.data
      ? Number(readSplAmountLE(reserveYAcc.data)) / 10 ** mintY.decimals
      : 0;

    const calculatePrice = () => {
      if (balanceX === 0) return 0;
      const rawPrice = balanceY / balanceX;
      return xIsBase ? rawPrice : 1 / rawPrice;
    };

    const initialPrice = calculatePrice();
    console.log(
      `🟢 Meteora initial price for ${meta.pair}: ${initialPrice.toFixed(6)}`
    );
    console.log(`🔵 Meteora WebSocket mode for ${meta.pair}`);

    onPrice({
      pair: meta.pair,
      dex: "meteora",
      price: initialPrice,
      slot: 0,
      eventLatencyMs: -1,
      slotGap: 0,
    });

    let lastPrice = initialPrice;

    const subX = this.conn.onAccountChange(
      reserveXPk,
      (accountInfo, ctx) => {
        try {
          balanceX =
            Number(readSplAmountLE(accountInfo.data)) / 10 ** mintX.decimals;
          const newPrice = calculatePrice();
          if (newPrice > 0 && Math.abs(newPrice - lastPrice) > 0.000001) {
            console.log(
              `📊 Meteora [X] price: ${newPrice.toFixed(6)} (slot ${ctx.slot})`
            );
            lastPrice = newPrice;
          }
          onPrice({
            pair: meta.pair,
            dex: "meteora",
            price: newPrice,
            slot: ctx.slot,
            eventLatencyMs: 0,
            slotGap: 0,
          });
        } catch (err) {
          console.error(`❌ Meteora X error:`, err);
        }
      },
      "processed"
    );

    const subY = this.conn.onAccountChange(
      reserveYPk,
      (accountInfo, ctx) => {
        try {
          balanceY =
            Number(readSplAmountLE(accountInfo.data)) / 10 ** mintY.decimals;
          const newPrice = calculatePrice();
          if (newPrice > 0 && Math.abs(newPrice - lastPrice) > 0.000001) {
            console.log(
              `📊 Meteora [Y] price: ${newPrice.toFixed(6)} (slot ${ctx.slot})`
            );
            lastPrice = newPrice;
          }
          onPrice({
            pair: meta.pair,
            dex: "meteora",
            price: newPrice,
            slot: ctx.slot,
            eventLatencyMs: 0,
            slotGap: 0,
          });
        } catch (err) {
          console.error(`❌ Meteora Y error:`, err);
        }
      },
      "processed"
    );

    return () => {
      this.conn.removeAccountChangeListener(subX);
      this.conn.removeAccountChangeListener(subY);
    };
  }
}
