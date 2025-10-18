/**
 * Find pool addresses for BONK and JUP tokens
 */
const WSOL = "So11111111111111111111111111111111111111112";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const JUP = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
async function findRaydiumPool(mint1, mint2, name) {
    console.log(`\n🔍 Finding Raydium pools for ${name}...`);
    const url = `https://api-v3.raydium.io/pools/info/mint?mint1=${mint1}&mint2=${mint2}&poolType=all&poolSortField=liquidity&sortType=desc&pageSize=5`;
    try {
        const res = await fetch(url, { headers: { "accept": "application/json" } });
        if (!res.ok) {
            console.error(`❌ Failed to fetch: ${res.status}`);
            return;
        }
        const json = await res.json();
        if (json.data && json.data.data && json.data.data.length > 0) {
            // Filter for Standard AMM (type: "Standard")
            const standardPools = json.data.data.filter((p) => p.type === "Standard");
            if (standardPools.length > 0) {
                const pool = standardPools[0];
                console.log(`✅ ${name} Raydium Pool Found:`);
                console.log(`   ID: ${pool.id}`);
                console.log(`   Type: ${pool.type}`);
                console.log(`   Liquidity: $${pool.tvl?.toLocaleString()}`);
                console.log(`   Fee: ${pool.feeRate * 100}%`);
            }
            else {
                console.log(`⚠️  No Standard AMM pools found for ${name}`);
            }
        }
        else {
            console.log(`❌ No pools found for ${name}`);
        }
    }
    catch (err) {
        console.error(`❌ Error fetching ${name}:`, err);
    }
}
async function findOrcaPool(mint1, mint2, name) {
    console.log(`\n🔍 Finding Orca pools for ${name}...`);
    console.log(`   Note: You'll need to search manually on https://www.orca.so/pools`);
    console.log(`   Mint1: ${mint1}`);
    console.log(`   Mint2: ${mint2}`);
}
async function main() {
    console.log("🚀 Finding Pool Addresses for BONK and JUP\n");
    console.log("=".repeat(60));
    // BONK/SOL
    await findRaydiumPool(BONK, WSOL, "BONK/SOL");
    await findOrcaPool(BONK, WSOL, "BONK/SOL");
    console.log("\n" + "=".repeat(60));
    // JUP/USDC
    await findRaydiumPool(JUP, USDC, "JUP/USDC");
    await findOrcaPool(JUP, USDC, "JUP/USDC");
    console.log("\n" + "=".repeat(60));
    console.log("\n✨ Done! Use the pool IDs above in poolRegistry.ts");
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
export {};
//# sourceMappingURL=findPools.js.map