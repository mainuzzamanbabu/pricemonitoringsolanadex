/**
 * Test script to compare Raydium WebSocket methods
 * Based on the reference script that works well
 */
import "dotenv/config";
import { Connection, PublicKey } from "@solana/web3.js";
import { getMint } from "@solana/spl-token";
import { LIQUIDITY_STATE_LAYOUT_V4 } from "@raydium-io/raydium-sdk";

const RPC_HTTP = process.env.RPC_PRIMARY || "https://solana-rpc.publicnode.com";
const RPC_WS = process.env.RPC_WS || "wss://solana-rpc.publicnode.com";
const COMMIT = "processed" as const;

// Raydium SOL/USDC pool
const RAYDIUM_SOL_USDC = new PublicKey(
  "58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2"
);

// Helper to read SPL token amount (u64 LE at offset 64)
function readSplAmountLE(buf: Buffer): bigint {
  if (buf.length < 72) return 0n;
  return buf.readBigUInt64LE(64);
}

async function main() {
  const conn = new Connection(RPC_HTTP, {
    commitment: COMMIT,
  });

  console.log("🔍 Testing Raydium WebSocket subscription");
  console.log(`📡 RPC: ${RPC_HTTP.substring(0, 50)}...`);
  console.log(`🏊 Pool: ${RAYDIUM_SOL_USDC.toBase58()}\n`);

  // Get pool state
  const info = await conn.getAccountInfo(RAYDIUM_SOL_USDC);
  if (!info?.data) throw new Error("Pool account not found");
  const state = LIQUIDITY_STATE_LAYOUT_V4.decode(info.data);

  console.log(`Base Vault: ${state.baseVault.toBase58()}`);
  console.log(`Quote Vault: ${state.quoteVault.toBase58()}\n`);

  // Get mint decimals
  const [baseMintAcc, quoteMintAcc] = await Promise.all([
    getMint(conn, state.baseMint),
    getMint(conn, state.quoteMint),
  ]);
  const baseDec = baseMintAcc.decimals;
  const quoteDec = quoteMintAcc.decimals;

  console.log(`Base decimals: ${baseDec}`);
  console.log(`Quote decimals: ${quoteDec}\n`);

  // Fetch initial balances
  const [baseAcc0, quoteAcc0] = await Promise.all([
    conn.getAccountInfo(state.baseVault),
    conn.getAccountInfo(state.quoteVault),
  ]);

  let baseRaw: bigint = baseAcc0?.data ? readSplAmountLE(baseAcc0.data) : 0n;
  let quoteRaw: bigint = quoteAcc0?.data ? readSplAmountLE(quoteAcc0.data) : 0n;

  const compute = () => {
    const base = Number(baseRaw) / 10 ** baseDec;
    const quote = Number(quoteRaw) / 10 ** quoteDec;
    return base > 0 ? quote / base : undefined;
  };

  const pInit = compute();
  console.log(`✅ Initial price: $${pInit?.toFixed(6) || "N/A"}`);
  console.log(`   Base: ${Number(baseRaw) / 10 ** baseDec} SOL`);
  console.log(`   Quote: ${Number(quoteRaw) / 10 ** quoteDec} USDC\n`);

  console.log("👂 Listening for updates...\n");

  let updateCount = 0;
  let lastPrice = pInit;

  // Subscribe to base vault
  const sA = conn.onAccountChange(
    state.baseVault,
    (acc, ctx) => {
      baseRaw = readSplAmountLE(acc.data);
      const p = compute();
      if (p !== undefined && Math.abs((lastPrice || 0) - p) > 0.000001) {
        updateCount++;
        console.log(
          `🟢 [${new Date().toISOString()}] BASE UPDATE #${updateCount}`
        );
        console.log(
          `   Price: $${p.toFixed(6)} (was $${lastPrice?.toFixed(6)})`
        );
        console.log(`   Slot: ${ctx.slot}`);
        console.log(`   Base: ${Number(baseRaw) / 10 ** baseDec} SOL\n`);
        lastPrice = p;
      }
    },
    COMMIT
  );

  // Subscribe to quote vault
  const sB = conn.onAccountChange(
    state.quoteVault,
    (acc, ctx) => {
      quoteRaw = readSplAmountLE(acc.data);
      const p = compute();
      if (p !== undefined && Math.abs((lastPrice || 0) - p) > 0.000001) {
        updateCount++;
        console.log(
          `🔵 [${new Date().toISOString()}] QUOTE UPDATE #${updateCount}`
        );
        console.log(
          `   Price: $${p.toFixed(6)} (was $${lastPrice?.toFixed(6)})`
        );
        console.log(`   Slot: ${ctx.slot}`);
        console.log(`   Quote: ${Number(quoteRaw) / 10 ** quoteDec} USDC\n`);
        lastPrice = p;
      }
    },
    COMMIT
  );

  // Keep alive
  process.on("SIGINT", () => {
    console.log("\n👋 Cleaning up...");
    conn.removeAccountChangeListener(sA);
    conn.removeAccountChangeListener(sB);
    process.exit(0);
  });

  // Heartbeat every 10 seconds
  setInterval(() => {
    const p = compute();
    console.log(
      `💓 Heartbeat: Price=$${p?.toFixed(6) || "N/A"} | Updates=${updateCount}`
    );
  }, 10000);
}

main().catch((e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});
