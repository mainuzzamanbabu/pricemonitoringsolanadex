/**
 * WS monitor for real pools (no Jupiter, free RPC)
 */
import "dotenv/config";
import { DirectDexMonitor } from "./services/directDexMonitor";
const TEST_PAIRS = [
    "SOL/USDC",
    "BONK/SOL",
    "JUP/USDC",
    "PYTH/USDC",
    "WIF/USDC",
];
async function main() {
    console.log("\n🚀 ATOMIC ARB MONITOR - ULTRA FAST MODE (150ms polling)");
    const mon = new DirectDexMonitor();
    let priceUpdateCount = 0;
    let lastLogTime = Date.now();
    mon.onPriceUpdate((p) => {
        priceUpdateCount++;
        const now = Date.now();
        // Log price updates every 2 seconds to show system is working
        if (now - lastLogTime > 2000) {
            const evt = p.eventLatencyMs >= 0 ? `${p.eventLatencyMs}ms` : "n/a";
            console.log(`📊 ${p.pair} | ${p.dex} | ${p.price.toFixed(6)} | slot=${p.slot} | evt=${evt} | updates/2s=${priceUpdateCount}`);
            lastLogTime = now;
            priceUpdateCount = 0;
        }
    });
    mon.onOpportunity((o) => {
        const spread = (((o.sell.price - o.buy.price) / o.buy.price) * 100).toFixed(4);
        const profitUSD = ((o.netProfitLamports / 1e9) * o.buy.price).toFixed(4);
        console.log(`\n💰💰💰 ARBITRAGE OPPORTUNITY DETECTED! 💰💰💰`);
        console.log(`   Pair: ${o.pair}`);
        console.log(`   BUY  @ ${o.buy.dex.toUpperCase().padEnd(8)} : $${o.buy.price.toFixed(6)}`);
        console.log(`   SELL @ ${o.sell.dex
            .toUpperCase()
            .padEnd(8)} : $${o.sell.price.toFixed(6)}`);
        console.log(`   Spread: ${spread}%`);
        console.log(`   Trade Size: ${o.sizeBase.toFixed(6)} ${o.pair.split("/")[0]}`);
        console.log(`   Gross Profit: ${o.expectedGrossQuoteOut.toFixed(4)} ${o.pair.split("/")[1]}`);
        console.log(`   Net Profit: ${o.netProfitLamports} lamports (~$${profitUSD})`);
        console.log(`   ⚡ EXECUTE NOW! ⚡\n`);
    });
    for (const p of TEST_PAIRS)
        await mon.startMonitoring(p);
    console.log("⏳ Running ultra-fast atomic arb detection… (Ctrl+C to stop)\n");
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
//# sourceMappingURL=test-realtime-monitor.js.map