import { Pair, Dex, PoolMeta } from "./poolRegistry";

export type PriceUpdate = {
  pair: Pair;
  dex: Dex;
  price: number;      // quote per 1 base (e.g., USDC per 1 SOL)
  slot: number;
  eventLatencyMs: number;  // now - firstSeen(slot) from SlotTracker; -1 if unknown
  slotGap: number;         // SlotTracker.currentSlot - slot
};

export type Opportunity = {
  pair: Pair;
  buy:  { dex: Dex; price: number; pool: PoolMeta };
  sell: { dex: Dex; price: number; pool: PoolMeta };
  expectedGrossQuoteOut: number;
  sizeBase: number;
  netProfitLamports: number;
};

// Callback for price updates from WebSocket subscriptions
export type WsPriceCb = (update: PriceUpdate) => void;

// Interface for DEX adapters
export interface DexAdapter {
  subscribePool(meta: PoolMeta, onPrice: WsPriceCb): Promise<() => void>;
  quoteExactIn?(meta: PoolMeta, amountIn: number): { quoteOut: number };
}
