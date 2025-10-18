// src/services/poolRegistry.ts
export type Dex = "orca" | "raydium" | "meteora" | "pumpswap";
export type Pair = string;

export type PoolMeta = {
  pair: Pair;
  dex: Dex;
  pool: string | "auto";
  baseMint: string;
  quoteMint: string;
  feeBps: number;
  quoteDecimals?: number;
};

export const POOLS: PoolMeta[] = [
  // === SOL/USDC - Primary pair across all DEXes ===
  {
    pair: "SOL/USDC",
    dex: "raydium",
    pool: "58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2",
    baseMint: "So11111111111111111111111111111111111111112",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 25,
  },
  {
    pair: "SOL/USDC",
    dex: "orca",
    pool: "Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE",
    baseMint: "So11111111111111111111111111111111111111112",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 30,
  },
  // METEORA - Commented out - needs proper DLMM bin parsing
  // {
  //   pair: "SOL/USDC",
  //   dex: "meteora",
  //   pool: "ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq",
  //   baseMint: "So11111111111111111111111111111111111111112",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 20,
  // },

  // === BONK/SOL - Multi-DEX support ===
  {
    pair: "BONK/SOL",
    dex: "orca",
    pool: "auto",
    baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    quoteMint: "So11111111111111111111111111111111111111112",
    feeBps: 30,
    quoteDecimals: 9,
  },
  {
    pair: "BONK/SOL",
    dex: "raydium",
    pool: "auto",
    baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    quoteMint: "So11111111111111111111111111111111111112",
    feeBps: 25,
    quoteDecimals: 9,
  },
  {
    pair: "BONK/SOL",
    dex: "meteora",
    pool: "auto",
    baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    quoteMint: "So11111111111111111111111111111111111111112",
    feeBps: 20,
    quoteDecimals: 9,
  },

  // === JUP/USDC - Jupiter token ===
  {
    pair: "JUP/USDC",
    dex: "raydium",
    pool: "auto",
    baseMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 25,
    quoteDecimals: 6,
  },
  {
    pair: "JUP/USDC",
    dex: "orca",
    pool: "auto",
    baseMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 30,
    quoteDecimals: 6,
  },
  {
    pair: "JUP/USDC",
    dex: "meteora",
    pool: "auto",
    baseMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 20,
    quoteDecimals: 6,
  },

  // === WIF/USDC - Dogwifhat ===
  {
    pair: "WIF/USDC",
    dex: "raydium",
    pool: "auto",
    baseMint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 25,
    quoteDecimals: 6,
  },
  {
    pair: "WIF/USDC",
    dex: "orca",
    pool: "auto",
    baseMint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 30,
    quoteDecimals: 6,
  },
  {
    pair: "WIF/USDC",
    dex: "meteora",
    pool: "auto",
    baseMint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
    quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    feeBps: 20,
    quoteDecimals: 6,
  },

  // === PUMPSWAP POOLS - COMMENTED FOR FUTURE USE ===
  // Uncomment when pumpswap adapter is ready
  // {
  //   pair: "SOL/USDC",
  //   dex: "pumpswap",
  //   pool: "auto",
  //   baseMint: "So11111111111111111111111111111111111111112",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 30,
  // },

  // === OLDER/COMMENTED PAIRS - Keep for reference ===
  // {
  //   pair: "BONK/USDC",
  //   dex: "orca",
  //   pool: "5y2jFFA3A8GNjRnVMg8LfTHbBg7y2vivopiK8LmGRP2B",
  //   baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  //   quoteMint: "So11111111111111111111111111111111111111112",
  //   feeBps: 30,
  //   quoteDecimals: 9,
  // },

  // === BONK/SOL - NEEDS MANUAL POOL ADDRESS LOOKUP ===
  // To find pool addresses:
  // 1. Go to https://raydium.io/liquidity-pools/ and search "BONK/SOL"
  // 2. Go to https://www.orca.so/pools and search "BONK/SOL"
  // 3. Copy the pool addresses from the URL or transaction details
  //
  // {
  //   pair: "BONK/SOL",
  //   dex: "raydium",
  //   pool: "YOUR_POOL_ADDRESS_HERE",
  //   baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  //   quoteMint: "So11111111111111111111111111111111111111112",
  //   feeBps: 25,
  //   quoteDecimals: 9
  // },
  // {
  //   pair: "BONK/SOL",
  //   dex: "orca",
  //   pool: "5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9",
  //   baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  //   quoteMint: "So11111111111111111111111111111111111111112",
  //   feeBps: 30,
  //   quoteDecimals: 9
  // },

  // === JUP/USDC - NEEDS MANUAL POOL ADDRESS LOOKUP ===
  // To find pool addresses:
  // 1. Go to https://raydium.io/liquidity-pools/ and search "JUP/USDC"
  // 2. Go to https://www.orca.so/pools and search "JUP/USDC"
  // 3. Copy the pool addresses from the URL or transaction details
  //
  // {
  //   pair: "JUP/USDC",
  //   dex: "raydium",
  //   pool: "YOUR_POOL_ADDRESS_HERE",
  //   baseMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 25,
  //   quoteDecimals: 6
  // },
  // {
  //   pair: "JUP/USDC",
  //   dex: "orca",
  //   pool: "YOUR_POOL_ADDRESS_HERE",
  //   baseMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 30,
  //   quoteDecimals: 6
  // }

  // === OTHER PAIRS - Commented for now ===
  // {
  //   pair: "WIF/USDC",
  //   dex: "raydium",
  //   pool: "EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx",
  //   baseMint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 25
  // },
  // {
  //   pair: "WIF/USDC",
  //   dex: "orca",
  //   pool: "3dKYbWsNf15opFLWurwT6P94X4fSknhdyz8WcPPDXny5",
  //   baseMint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 30
  // },
  // {
  //   pair: "PYTH/USDC",
  //   dex: "raydium",
  //   pool: "auto",
  //   baseMint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 25
  // },
  // {
  //   pair: "PYTH/USDC",
  //   dex: "orca",
  //   pool: "auto",
  //   baseMint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  //   quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  //   feeBps: 30
  // }
];

export function poolsForPair(pair: Pair) {
  return POOLS.filter((p) => p.pair === pair);
}

export function listPairs(): Pair[] {
  return [...new Set(POOLS.map((p) => p.pair))];
}
