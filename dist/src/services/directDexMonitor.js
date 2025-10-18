import { createConnection } from "./rpc";
import { DEFAULT_LIMITS, DEFAULT_TRADE } from "./config";
import { poolsForPair } from "./poolRegistry";
import { bestTwoLeg } from "./opportunityEngine";
import { SlotTracker } from "./slotTracker";
import { resolvePool } from "./poolResolvers"; // ⬅ add this import
export class DirectDexMonitor {
    constructor() {
        this.onPriceCbs = new Set();
        this.onOppCbs = new Set();
        this.latestQuotes = new Map();
        this.conn = createConnection("processed");
        this.slots = new SlotTracker(this.conn);
        this.slots.start();
    }
    onPriceUpdate(cb) { this.onPriceCbs.add(cb); }
    onOpportunity(cb) { this.onOppCbs.add(cb); }
    async startMonitoring(pair) {
        const metas = poolsForPair(pair);
        if (!metas.length) {
            console.log(`⚠️  No pool configuration for ${pair} - skipping`);
            return;
        }
        // ⬇️ Resolve any "auto" pools once up front
        const resolved = (await Promise.all(metas.map(async (m) => (await resolvePool(m)) || m))).filter(Boolean);
        if (resolved.length === 0) {
            console.warn(`⚠️  Could not resolve any pools for ${pair}`);
            return;
        }
        console.log(`🔄 Starting real-time WS monitoring for ${pair}...`);
        const pairQuotes = new Map();
        this.latestQuotes.set(pair, pairQuotes);
        const subOne = async (meta) => {
            try {
                const adapter = await this.getAdapter(meta.dex);
                await adapter.subscribePool(meta, (update) => {
                    const now = Date.now();
                    const currentSlot = this.slots.getCurrentSlot();
                    const slotGap = update.slot > 0 && currentSlot
                        ? Math.max(0, currentSlot - update.slot)
                        : 0;
                    // Always cache the latest price so we do not freeze a leg when we drop stale updates
                    const price = update.price;
                    pairQuotes.set(meta.dex, price);
                    const firstSeen = update.slot > 0 ? this.slots.getSlotFirstSeenMs(update.slot) : undefined;
                    const evtLatency = firstSeen ? now - firstSeen : -1;
                    // Emit price update to callbacks for UI/logging
                    this.onPriceCbs.forEach((cb) => cb({
                        pair,
                        dex: meta.dex,
                        price,
                        slot: update.slot,
                        eventLatencyMs: evtLatency,
                        slotGap,
                    }));
                    // If the update is too far behind the latest slot, do not use it for arbitrage checks.
                    if (update.slot > 0 && slotGap > DEFAULT_LIMITS.slotGapMax)
                        return;
                    // Check for arbitrage opportunities when we have prices from both DEXes
                    if (pairQuotes.size >= 2) {
                        const quotes = Array.from(pairQuotes.entries()).map(([dex, pr]) => ({
                            meta: resolved.find((m) => m.dex === dex),
                            price: pr,
                        }));
                        const baseIn = DEFAULT_TRADE.quoteSampleNotionalUSD / 180;
                        const opp = bestTwoLeg(pair, quotes, baseIn, resolved[0].quoteDecimals ?? 6);
                        if (opp && opp.netProfitLamports >= DEFAULT_TRADE.minProfitLamports) {
                            this.onOppCbs.forEach((cb) => cb(opp));
                        }
                    }
                });
            }
            catch (err) {
                console.warn(`⚠️  Failed to subscribe to ${meta.dex} pool for ${pair}:`, err instanceof Error ? err.message : err);
            }
        };
        await Promise.all(resolved.map(m => subOne(m)));
    }
    async stopMonitoring() {
        this.onPriceCbs.clear();
        this.onOppCbs.clear();
        this.slots.stop();
    }
    async getAdapter(dex) {
        if (dex === "orca") {
            const { OrcaAdapter } = await import("./dex/orcaAdapter");
            return new OrcaAdapter(this.conn);
        }
        if (dex === "raydium") {
            const { RaydiumAdapter } = await import("./dex/raydiumAdapter");
            return new RaydiumAdapter(this.conn);
        }
        throw new Error(`Unsupported dex ${dex}`);
    }
}
//# sourceMappingURL=directDexMonitor.js.map