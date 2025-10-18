export type RpcEndpoint = { http: string; ws?: string };

export const FREE_RPC_PRIMARY: RpcEndpoint = {
  http: process.env.RPC_PRIMARY || "https://solana-rpc.publicnode.com",
  ws: process.env.RPC_WS || "wss://solana-rpc.publicnode.com",
};

export const FREE_RPC_FALLBACKS: RpcEndpoint[] = [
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
  minProfitLamports: 20_000,
  priorityFeeLadder: [50, 200, 500, 1000, 2000],
  quoteSampleNotionalUSD: 25,
};
