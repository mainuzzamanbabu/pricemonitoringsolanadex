export function bestTwoLeg(pair, quotes, sizeBase, quoteDecimals) {
    if (quotes.length < 2)
        return null;
    const buy = quotes.reduce((a, b) => a.price < b.price ? a : b);
    const sell = quotes.reduce((a, b) => a.price > b.price ? a : b);
    if (sell.meta.dex === buy.meta.dex)
        return null;
    const grossOut = sizeBase * sell.price - sizeBase * buy.price;
    const netLamports = Math.floor(grossOut * 10 ** quoteDecimals);
    if (netLamports <= 0)
        return null;
    return {
        pair: pair,
        buy: { dex: buy.meta.dex, price: buy.price, pool: buy.meta },
        sell: { dex: sell.meta.dex, price: sell.price, pool: sell.meta },
        expectedGrossQuoteOut: grossOut,
        sizeBase,
        netProfitLamports: netLamports
    };
}
//# sourceMappingURL=opportunityEngine.js.map