import { PublicKey } from "@solana/web3.js";
import { LIQUIDITY_STATE_LAYOUT_V4, } from "@raydium-io/raydium-sdk";
import { getMint } from "@solana/spl-token";
async function fetchJson(url) {
    const res = await fetch(url, {
        headers: { "user-agent": "arb-bot/1.0 (+https://example.local)" },
    });
    if (!res.ok)
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
    return res.json();
}
async function resolveRaydiumPoolId(baseMint, quoteMint) {
    const q = (a, b) => `https://api-v3.raydium.io/pools?mint1=${a}&mint2=${b}`;
    for (const [a, b] of [
        [baseMint, quoteMint],
        [quoteMint, baseMint],
    ]) {
        try {
            const j = await fetchJson(q(a, b));
            const first = j?.data?.[0];
            if (first?.id)
                return String(first.id);
        }
        catch { }
    }
    return null;
}
async function getRaydiumPoolKeys(conn, poolId) {
    const info = await conn.getAccountInfo(poolId);
    if (!info?.data)
        throw new Error("Raydium: pool account not found");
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
    };
}
export class RaydiumAdapter {
    constructor(conn) {
        this.conn = conn;
    }
    async subscribePool(meta, onPrice) {
        let poolId;
        if (meta.pool === "auto") {
            const id = await resolveRaydiumPoolId(meta.baseMint, meta.quoteMint);
            if (!id) {
                console.warn(`  Raydium: could not resolve pool id for ${meta.pair}`);
                return () => { };
            }
            poolId = id;
        }
        else {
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
        const fetchVaultState = async () => {
            const [baseResp, quoteResp] = await Promise.all([
                this.conn.getTokenAccountBalance(keys.baseVault, "processed"),
                this.conn.getTokenAccountBalance(keys.quoteVault, "processed"),
            ]);
            const base = Number(baseResp.value.amount) / 10 ** baseDecimals;
            const quote = Number(quoteResp.value.amount) / 10 ** quoteDecimals;
            if (base <= 0)
                return null;
            return {
                price: quote / base,
                slot: Math.max(baseResp.context.slot, quoteResp.context.slot),
            };
        };
        const p0 = await fetchVaultState();
        if (p0 != null) {
            console.log(`🟢 Raydium initial price for ${meta.pair}: ${p0.price} (slot ${p0.slot})`);
            onPrice({
                pair: meta.pair,
                dex: "raydium",
                price: p0.price,
                slot: p0.slot,
                eventLatencyMs: -1,
                slotGap: 0,
            });
        }
        console.log(`🔵 Raydium ultra-fast polling for ${meta.pair} (every 150ms for atomic arb)`);
        let lastLoggedPrice = p0?.price || 0;
        let isPolling = false;
        const pollPrice = async () => {
            if (isPolling)
                return;
            isPolling = true;
            try {
                const startTime = Date.now();
                const state = await fetchVaultState();
                if (!state)
                    return;
                const fetchLatency = Date.now() - startTime;
                // Always emit to arb engine (even if same price)
                onPrice({
                    pair: meta.pair,
                    dex: "raydium",
                    price: state.price,
                    slot: state.slot,
                    eventLatencyMs: fetchLatency,
                    slotGap: 0,
                });
                // Only log if price actually changed (to avoid spam)
                const priceChanged = Math.abs(state.price - lastLoggedPrice) /
                    Math.max(Math.abs(lastLoggedPrice), 1e-9) >
                    0.0001; // 0.01% threshold
                if (priceChanged) {
                    lastLoggedPrice = state.price;
                    console.log(`🔄 Raydium price updated for ${meta.pair} at slot ${state.slot}`);
                    console.log(`📈 Raydium new price for ${meta.pair}: ${state.price} (fetch: ${fetchLatency}ms)`);
                }
            }
            catch (err) {
                if (!String(err).includes("429") &&
                    !String(err).includes("Too Many Requests")) {
                    console.error(`❌ Raydium polling error:`, err);
                }
            }
            finally {
                isPolling = false;
            }
        };
        // Ultra-fast polling: 150ms for atomic arb detection
        const pollInterval = setInterval(pollPrice, 150);
        return () => {
            clearInterval(pollInterval);
        };
    }
}
//# sourceMappingURL=raydiumAdapter.js.map