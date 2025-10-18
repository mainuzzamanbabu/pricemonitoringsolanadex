/**
 * Discover Raydium pools (free) and print SOL/USDC via mint-based endpoint.
 */
const WSOL = "So11111111111111111111111111111111111111112";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
async function main() {
    const url = `https://api-v3.raydium.io/pools/info/mint?mint1=${WSOL}&mint2=${USDC}&poolType=all`;
    const res = await fetch(url, { headers: { "accept": "application/json" } });
    if (!res.ok) {
        console.error("Failed to fetch:", res.status, await res.text());
        process.exit(1);
    }
    const json = await res.json();
    console.log(JSON.stringify(json, null, 2));
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
export {};
//# sourceMappingURL=discoverRaydium.js.map