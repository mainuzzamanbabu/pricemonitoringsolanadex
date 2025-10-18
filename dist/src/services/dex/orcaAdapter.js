import { PublicKey, Keypair } from "@solana/web3.js";
import { AnchorProvider, Wallet } from "@coral-xyz/anchor";
import { WhirlpoolContext, buildWhirlpoolClient, ORCA_WHIRLPOOL_PROGRAM_ID, PDAUtil, PriceMath, } from "@orca-so/whirlpools-sdk"; // legacy SDK for web3.js v1
import { getMint } from "@solana/spl-token";
/**
 * Orca CLMM adapter (Whirlpools).
 * Works with web3.js v1 via the *legacy* SDK.
 * - If `meta.pool` is "auto": derive a valid whirlpool PDA by trying common tick spacings.
 * - Subscribes to the whirlpool account itself; recomputes price from sqrtPrice on every change.
 */
export class OrcaAdapter {
    constructor(conn) {
        this.conn = conn;
    }
    buildClient() {
        // read-only “wallet” (no tx signing required for monitoring)
        const wallet = new Wallet(Keypair.generate());
        const provider = new AnchorProvider(this.conn, wallet, {
            commitment: "processed",
        });
        const ctx = WhirlpoolContext.withProvider(provider, ORCA_WHIRLPOOL_PROGRAM_ID);
        return buildWhirlpoolClient(ctx);
    }
    async resolveWhirlpool(meta) {
        if (meta.pool !== "auto")
            return new PublicKey(meta.pool);
        const mintA = new PublicKey(meta.baseMint);
        const mintB = new PublicKey(meta.quoteMint);
        // Default Orca whirlpools config on mainnet
        const whirlpoolsConfig = new PublicKey("2LecshUwdy9xi7meFgHtFJQNSKk4KdTrcpvaB56dP2NQ");
        // typical tick spacings used on mainnet
        const spacings = [1, 2, 4, 8, 16, 32, 64, 128, 256];
        for (const ts of spacings) {
            // try (A,B)
            const pda1 = PDAUtil.getWhirlpool(ORCA_WHIRLPOOL_PROGRAM_ID, whirlpoolsConfig, mintA, mintB, ts).publicKey;
            const acc1 = await this.conn.getAccountInfo(pda1);
            if (acc1?.data?.length)
                return pda1;
            // try (B,A)
            const pda2 = PDAUtil.getWhirlpool(ORCA_WHIRLPOOL_PROGRAM_ID, whirlpoolsConfig, mintB, mintA, ts).publicKey;
            const acc2 = await this.conn.getAccountInfo(pda2);
            if (acc2?.data?.length)
                return pda2;
        }
        throw new Error(`Orca: no initialized whirlpool for ${meta.pair}`);
    }
    async subscribePool(meta, onPrice) {
        const client = this.buildClient();
        const poolPk = await this.resolveWhirlpool(meta);
        // get initial pool state + decimals
        const pool = await client.getPool(poolPk);
        const data = pool.getData();
        const [mintA, mintB] = await Promise.all([
            getMint(this.conn, data.tokenMintA),
            getMint(this.conn, data.tokenMintB),
        ]);
        const calc = (sqrtPriceX64) => {
            const p = PriceMath.sqrtPriceX64ToPrice(sqrtPriceX64, mintA.decimals, mintB.decimals);
            return p.toNumber(); // base priced in quote - Decimal.js returns a Decimal, not a Price with toSignificant
        };
        // emit once
        const initialPrice = calc(data.sqrtPrice);
        console.log(`🟢 Orca initial price for ${meta.pair}: ${initialPrice}`);
        onPrice({
            pair: meta.pair,
            dex: "orca",
            price: initialPrice,
            slot: 0,
            eventLatencyMs: -1,
            slotGap: 0,
        });
        // subscribe to whirlpool account for live sqrtPrice updates
        console.log(`🔵 Orca real-time WS for ${meta.pair} (pool: ${poolPk.toBase58()})`);
        let lastLoggedPrice = initialPrice;
        const subId = this.conn.onAccountChange(poolPk, async (accountInfo, ctx) => {
            try {
                const eventStartTime = Date.now();
                // Parse sqrtPrice directly from account data (u128 at offset 65)
                // Account layout: discriminator(8) + whirlpoolsConfig(32) + whirlpoolBump(1) +
                // tickSpacing(2) + feeTierIndexSeed(2) + feeRate(2) + protocolFeeRate(2) +
                // liquidity(16) + sqrtPrice(16) = offset 65 for sqrtPrice
                const sqrtPriceOffset = 8 + 32 + 1 + 2 + 2 + 2 + 2 + 16;
                const sqrtPriceBuffer = accountInfo.data.slice(sqrtPriceOffset, sqrtPriceOffset + 16);
                // Read as little-endian u128
                let sqrtPrice = BigInt(0);
                for (let i = 0; i < 16; i++) {
                    sqrtPrice |= BigInt(sqrtPriceBuffer[i]) << BigInt(8 * i);
                }
                const newPrice = calc(sqrtPrice);
                const processingTime = Date.now() - eventStartTime;
                // Always emit to arb engine
                onPrice({
                    pair: meta.pair,
                    dex: "orca",
                    price: newPrice,
                    slot: ctx.slot,
                    eventLatencyMs: processingTime,
                    slotGap: 0,
                });
                // Only log if price changed significantly (to reduce spam)
                const priceChanged = Math.abs(newPrice - lastLoggedPrice) / lastLoggedPrice > 0.0001; // 0.01% threshold
                if (priceChanged) {
                    lastLoggedPrice = newPrice;
                    console.log(`🔄 Orca account changed for ${meta.pair} at slot ${ctx.slot}`);
                    console.log(`📈 Orca new price for ${meta.pair}: ${newPrice} (process: ${processingTime}ms)`);
                }
            }
            catch (err) {
                console.error(`❌ Orca error updating ${meta.pair}:`, err);
            }
        }, "processed" // Use processed for fastest updates (was confirmed before)
        );
        return () => this.conn.removeAccountChangeListener(subId);
    }
}
//# sourceMappingURL=orcaAdapter.js.map