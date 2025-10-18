export function bps(n: number) { return n / 10_000; }

export function slippageMinOut(
  expectedOut: number,
  maxSlippageBps: number,
  profitFloorQuote: number
) {
  const s = bps(maxSlippageBps);
  return Math.floor(expectedOut * (1 - s) + profitFloorQuote);
}

export function estimatePriorityFeeLamports(): number {
  // Static placeholder ladder; tune as needed.
  return 2_000_000; // ~example total lamports; adjust later
}
