import { PoolMeta } from "./poolRegistry";
import { Opportunity } from "./types";

type DexQuote = { meta: PoolMeta; price: number };

export function bestTwoLeg(
  pair: string,
  quotes: DexQuote[],
  sizeBase: number,
  quoteDecimals: number
): Opportunity | null {
  if (quotes.length < 2) return null;

  // Filter out invalid prices (0, negative, NaN, Infinity)
  const validQuotes = quotes.filter(
    (q) => q.price > 0 && isFinite(q.price) && !isNaN(q.price)
  );

  if (validQuotes.length < 2) return null;

  const buy = validQuotes.reduce((a, b) => (a.price < b.price ? a : b));
  const sell = validQuotes.reduce((a, b) => (a.price > b.price ? a : b));
  if (sell.meta.dex === buy.meta.dex) return null;

  const grossOut = sizeBase * sell.price - sizeBase * buy.price;
  const netLamports = Math.floor(grossOut * 10 ** quoteDecimals);
  if (netLamports <= 0) return null;

  return {
    pair: pair as any,
    buy: { dex: buy.meta.dex, price: buy.price, pool: buy.meta },
    sell: { dex: sell.meta.dex, price: sell.price, pool: sell.meta },
    expectedGrossQuoteOut: grossOut,
    sizeBase,
    netProfitLamports: netLamports,
  };
}
