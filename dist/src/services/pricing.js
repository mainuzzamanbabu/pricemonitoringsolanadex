export function bps(n) { return n / 10000; }
export function slippageMinOut(expectedOut, maxSlippageBps, profitFloorQuote) {
    const s = bps(maxSlippageBps);
    return Math.floor(expectedOut * (1 - s) + profitFloorQuote);
}
export function estimatePriorityFeeLamports() {
    // Static placeholder ladder; tune as needed.
    return 2000000; // ~example total lamports; adjust later
}
//# sourceMappingURL=pricing.js.map