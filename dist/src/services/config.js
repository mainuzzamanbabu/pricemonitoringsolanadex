export const FREE_RPC_PRIMARY = {
    // http: process.env.RPC_PRIMARY || "https://mainnet.helius-rpc.com/?api-key=006ee7a6-cff4-4a4c-8e38-2e153bf2e69d",
    // ws:   process.env.RPC_WS      || "wss://mainnet.helius-rpc.com/?api-key=006ee7a6-cff4-4a4c-8e38-2e153bf2e69d"
    http: process.env.RPC_PRIMARY || "https://solana-rpc.publicnode.com",
    ws: process.env.RPC_WS || "wss://solana-rpc.publicnode.com",
};
export const FREE_RPC_FALLBACKS = [
// Add more free/public endpoints if you have them
];
export const DEFAULT_LIMITS = {
    debounceMs: 100,
    maxSubscriptions: 40,
    retryBaseMs: 400,
    retryMaxMs: 8000,
    slotGapMax: 3,
};
export const DEFAULT_TRADE = {
    maxNotionalUSD: 50,
    maxSlippageBps: 50,
    minProfitLamports: 20000,
    priorityFeeLadder: [50, 200, 500, 1000, 2000],
    quoteSampleNotionalUSD: 25,
};
//# sourceMappingURL=config.js.map