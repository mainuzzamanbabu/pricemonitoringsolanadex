export const POOLS = [
    // === SOL/USDC - Testing only ===
    {
        pair: "SOL/USDC",
        dex: "raydium",
        pool: "58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2",
        baseMint: "So11111111111111111111111111111111111111112",
        quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        feeBps: 25
    },
    {
        pair: "SOL/USDC",
        dex: "orca",
        pool: "Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE",
        baseMint: "So11111111111111111111111111111111111111112",
        quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        feeBps: 30
    },
    {
        pair: "BONK/SOL",
        dex: "orca",
        pool: "4Aao3YFYYQPcmkz2hJu6jXfkMJS3ySgNGGYmyhE5VFWM",
        baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
        quoteMint: "So11111111111111111111111111111111111111112",
        feeBps: 30,
        quoteDecimals: 9
    },
    {
        pair: "BONK/SOL",
        dex: "raydium",
        pool: "CkMWbfoot2LZtvPpPJXXdXEc8pypNXe3L94ezkZ7qdDw",
        baseMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
        quoteMint: "So11111111111111111111111111111111111111112",
        feeBps: 25,
        quoteDecimals: 9
    },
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
    //   pool: "YOUR_POOL_ADDRESS_HERE",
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
export function poolsForPair(pair) {
    return POOLS.filter((p) => p.pair === pair);
}
export function listPairs() {
    return [...new Set(POOLS.map((p) => p.pair))];
}
//# sourceMappingURL=poolRegistry.js.map