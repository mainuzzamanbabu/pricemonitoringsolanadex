/**
 * WS monitor for real pools (no Jupiter, free RPC)
 */
import "dotenv/config";
import { DirectDexMonitor } from "./services/directDexMonitor";

// Start with just SOL/USDC across 3 DEXes to test latency
// Add more pairs once you verify low latency
const TEST_PAIRS = [
  "SOL/USDC",
  // "BONK/SOL",    // Uncomment after SOL/USDC works well
  // "JUP/USDC",    // Uncomment to add more pairs
  // "WIF/USDC",    // Uncomment to add more pairs
] as const;

async function main() {
  console.log("\n🚀 ATOMIC ARB MONITOR - ULTRA LOW LATENCY (WebSocket Mode)");
  console.log("📡 Monitoring: Orca (CLMM), Meteora (DLMM)");
  console.log("🎯 Real-time WebSocket price feeds from multiple DEX pools");
  console.log("   Raydium temporarily disabled due to update issues\n");

  const mon = new DirectDexMonitor();

  let priceUpdateCount = 0;
  let lastLogTime = Date.now();
  const latencies: number[] = [];
  const dexUpdateCounts = new Map<string, number>();
  const dexLastPrices = new Map<string, number>();

  mon.onPriceUpdate((p) => {
    priceUpdateCount++;
    const now = Date.now();

    // Track updates per DEX
    dexUpdateCounts.set(p.dex, (dexUpdateCounts.get(p.dex) || 0) + 1);

    // Check if price actually changed
    const lastPrice = dexLastPrices.get(p.dex);
    const priceChanged = !lastPrice || Math.abs(p.price - lastPrice) > 0.000001;
    dexLastPrices.set(p.dex, p.price);

    // Track latency stats
    if (p.eventLatencyMs >= 0) {
      latencies.push(p.eventLatencyMs);
      // Keep only last 100 measurements
      if (latencies.length > 100) latencies.shift();
    }

    // Log price updates every 3 seconds to show system is working
    if (now - lastLogTime > 3000) {
      const evt = p.eventLatencyMs >= 0 ? `${p.eventLatencyMs}ms` : "n/a";
      const avgLatency =
        latencies.length > 0
          ? (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1)
          : "n/a";

      const dexStats = Array.from(dexUpdateCounts.entries())
        .map(([dex, count]) => `${dex}:${count}`)
        .join(" | ");

      const changeIndicator = priceChanged ? "🔄" : "⏸️";

      console.log(
        `${changeIndicator} ${p.pair} | ${p.dex.padEnd(8)} | $${p.price.toFixed(
          6
        )} | slot=${p.slot} | evt=${evt} | avg=${avgLatency}ms`
      );
      console.log(`   📈 Updates/3s: ${dexStats}`);

      lastLogTime = now;
      priceUpdateCount = 0;
      dexUpdateCounts.clear();
    }
  });

  mon.onOpportunity((o) => {
    const spread = (((o.sell.price - o.buy.price) / o.buy.price) * 100).toFixed(
      4
    );
    const profitUSD = (
      ((o.netProfitLamports / 1e6) * o.sell.price) /
      1000
    ).toFixed(4);

    console.log(`\n💰 ARBITRAGE OPPORTUNITY! 💰`);
    console.log(
      `   ${o.pair}: BUY @ ${o.buy.dex.toUpperCase()} $${o.buy.price.toFixed(
        6
      )} → SELL @ ${o.sell.dex.toUpperCase()} $${o.sell.price.toFixed(6)}`
    );
    console.log(
      `   Spread: ${spread}% | Size: ${o.sizeBase.toFixed(
        4
      )} | Profit: ~$${profitUSD}\n`
    );
  });

  for (const p of TEST_PAIRS) await mon.startMonitoring(p);
  console.log(
    "⏳ Running ultra-low-latency atomic arb detection… (Ctrl+C to stop)\n"
  );
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
