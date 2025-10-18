/**
 * Find most active Raydium pools by 24h volume
 */

async function findActiveRaydiumPools() {
  console.log("🔍 Fetching Raydium pools for SOL/USDC...\n");

  try {
    // Try multiple API endpoints
    const endpoints = [
      "https://api-v3.raydium.io/pools/info/list?poolType=all&poolSortField=volume24h&sortType=desc&pageSize=100&page=1",
      "https://api-v3.raydium.io/pools/info/mint?mint1=So11111111111111111111111111111111111111112&mint2=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    ];

    for (const endpoint of endpoints) {
      console.log(`Trying: ${endpoint.split("?")[0]}...`);

      const response = await fetch(endpoint);
      const data: any = await response.json();

      if (!data?.data || data.data.length === 0) {
        console.log("  ❌ No data from this endpoint\n");
        continue;
      }

      // Filter for SOL/USDC pools
      const solUsdcPools = data.data.filter((pool: any) => {
        const symbols = [
          pool.mintA?.symbol,
          pool.mintB?.symbol,
          pool.baseMint,
          pool.quoteMint,
        ].filter(Boolean);

        const hasSOL = symbols.some(
          (s: string) =>
            s?.includes("SOL") ||
            s === "So11111111111111111111111111111111111111112"
        );
        const hasUSDC = symbols.some(
          (s: string) =>
            s?.includes("USDC") ||
            s === "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
        );

        return hasSOL && hasUSDC;
      });

      if (solUsdcPools.length === 0) {
        console.log("  ❌ No SOL/USDC pools found\n");
        continue;
      }

      console.log(`  ✅ Found ${solUsdcPools.length} SOL/USDC pools\n`);

      solUsdcPools.slice(0, 5).forEach((pool: any, index: number) => {
        const volume24h = pool.day?.volume || pool.volume24h || 0;
        const tvl = pool.tvl || 0;
        const type = pool.type || pool.poolType || "unknown";
        const feeRate =
          pool.feeRate ||
          pool.tradeFeeRate ||
          pool.ammConfig?.tradeFeeRate ||
          0;

        console.log(
          `${index + 1}. ${pool.poolName || pool.name || "SOL-USDC"}`
        );
        console.log(`   Pool ID: ${pool.id || pool.address}`);
        console.log(`   Type: ${type}`);
        console.log(`   24h Volume: $${(volume24h / 1_000_000).toFixed(2)}M`);
        console.log(`   TVL: $${(tvl / 1_000_000).toFixed(2)}M`);
        console.log(
          `   Fee: ${
            typeof feeRate === "number" ? (feeRate * 100).toFixed(3) : feeRate
          }%`
        );
        console.log("");
      });

      console.log("\n✨ Use the Pool ID from the highest volume pool");
      console.log("Update src/services/poolRegistry.ts with:");
      console.log(
        `  pool: "${solUsdcPools[0].id || solUsdcPools[0].address}"\n`
      );
      return;
    }

    console.log("❌ Could not fetch pools from any endpoint");
  } catch (error) {
    console.error("❌ Error fetching pools:", error);
  }
}

findActiveRaydiumPools();
