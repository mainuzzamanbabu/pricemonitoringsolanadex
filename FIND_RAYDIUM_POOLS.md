# Quick Raydium Pool Finder Script

This will help you find the most active Raydium pools for SOL/USDC.

Run this in your browser console on https://raydium.io/liquidity-pools/

```javascript
// Copy-paste this into browser console on Raydium website
// Look for SOL/USDC pools sorted by volume

const pools = document.querySelectorAll("[data-pool-id]");
pools.forEach((pool) => {
  const volume = pool.querySelector(".volume")?.textContent;
  const name = pool.querySelector(".pool-name")?.textContent;
  const poolId = pool.getAttribute("data-pool-id");
  if (name?.includes("SOL") && name?.includes("USDC")) {
    console.log(`${name}: ${poolId} - Volume: ${volume}`);
  }
});
```

## Alternative: Use Raydium API to find high-volume pools

```bash
curl "https://api-v3.raydium.io/pools/info/list?poolType=all&poolSortField=volume24h&sortType=desc&pageSize=10&page=1" | jq '.data[] | select(.mintA.symbol == "SOL" or .mintB.symbol == "SOL") | select(.mintA.symbol == "USDC" or .mintB.symbol == "USDC") | {name: .poolName, id: .id, volume24h: .day.volume, tvl: .tvl}'
```

## Known High-Volume Raydium SOL/USDC Pools:

1. **Main Pool (CLMM)**: `7XawhbbxtsRcQA8KTkHT9f9nc6d69UwqCDh6U5EEbEmX`
2. **AMM V4 Pool**: `58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2` (current - might be low volume)
3. **Alternative**: Check https://api-v3.raydium.io/pools/info/mint?mint1=So11111111111111111111111111111111111111112&mint2=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

Update your pool registry with the highest volume pool!
