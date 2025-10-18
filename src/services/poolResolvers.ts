import { PoolMeta } from "./poolRegistry";

/** tiny helper with UA to avoid CF blocks on Node fetch */
async function getJson<T>(url: string, retries = 3): Promise<T> {
  let lastError: Error | null = null;

  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url, {
        headers: {
          accept: "application/json",
          // some endpoints block default node UA; this keeps them happy
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        },
      });

      if (r.status === 429) {
        // Rate limited - exponential backoff
        const delay = Math.min(1000 * Math.pow(2, i), 8000);
        if (i < retries - 1) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
      }

      if (!r.ok) throw new Error(`${r.status} ${r.statusText}: ${url}`);
      return r.json() as Promise<T>;
    } catch (err) {
      lastError = err as Error;
      if (i < retries - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (i + 1)));
      }
    }
  }

  throw lastError || new Error(`Failed to fetch ${url}`);
}

// in-memory cache
const cache = new Map<string, PoolMeta>();

// try both mint orders for endpoints that are order-sensitive
function bothOrders(baseMint: string, quoteMint: string) {
  return [
    { m1: baseMint, m2: quoteMint },
    { m1: quoteMint, m2: baseMint },
  ];
}

export async function resolvePool(meta: PoolMeta): Promise<PoolMeta | null> {
  // include pool in key so we also cache fixed-ID enrichments
  const key = `${meta.dex}:${meta.pool}:${meta.baseMint}:${meta.quoteMint}:${meta.pair}`;
  if (cache.has(key)) return cache.get(key)!;

  if (meta.dex === "raydium") {
    try {
      let best: any | null = null;

      if (meta.pool === "auto") {
        // Raydium by mints - try different API endpoints
        for (const { m1, m2 } of bothOrders(meta.baseMint, meta.quoteMint)) {
          // Try the pools endpoint which is more reliable
          const endpoints = [
            `https://api-v3.raydium.io/pools/info/mint?mint1=${m1}&mint2=${m2}&poolType=all&poolSortField=default&sortType=desc&pageSize=10&page=1`,
            `https://api-v3.raydium.io/pools/info/mint?mint1=${m1}&mint2=${m2}`,
          ];

          for (const url of endpoints) {
            try {
              const j: any = await getJson(url);
              const arr: any[] = j?.data ?? [];
              if (arr.length) {
                best = arr.sort(
                  (a: any, b: any) => (b.tvl || 0) - (a.tvl || 0)
                )[0];
                break;
              }
            } catch (err) {
              // Continue to next endpoint
              continue;
            }
          }

          if (best) break;
        }
      } else {
        // fixed id → ask Raydium for full record so we get vaults/decimals
        const url = `https://api-v3.raydium.io/pools/info/ids?ids=${meta.pool}`;
        const j: any = await getJson(url).catch(() => null);
        const arr: any[] = j?.data ?? [];
        best =
          arr.find(
            (x: any) =>
              x.id === meta.pool ||
              x.pool_id === meta.pool ||
              x.ammId === meta.pool ||
              x.clmmId === meta.pool
          ) ?? null;
      }

      if (!best) return null;

      const poolId = best.id || best.pool_id || best.ammId || best.clmmId;

      // normalize likely field names from Raydium API variants
      const baseVault =
        best.baseVault ||
        best.base_vault ||
        best.baseTokenVault ||
        best.base_vault_address;
      const quoteVault =
        best.quoteVault ||
        best.quote_vault ||
        best.quoteTokenVault ||
        best.quote_vault_address;

      const baseDecimals =
        best.baseDecimals ?? best.base_decimals ?? guessDecimals(meta.baseMint);
      const quoteDecimals =
        best.quoteDecimals ??
        best.quote_decimals ??
        guessDecimals(meta.quoteMint);

      const resolved: PoolMeta = {
        ...meta,
        pool: poolId ?? meta.pool,
        // adapter reads these
        // @ts-expect-error augment at runtime
        extra: { baseVault, quoteVault, baseDecimals, quoteDecimals },
      };
      cache.set(key, resolved);
      return resolved;
    } catch {
      return null;
    }
  }

  if (meta.dex === "orca") {
    try {
      // Orca Whirlpools list
      const j: any = await getJson(
        "https://api.mainnet.orca.so/v1/whirlpool/list"
      ).catch(() => null);
      const pools: any[] = j?.whirlpools ?? j ?? [];
      if (!Array.isArray(pools) || pools.length === 0) return null;

      // match either by address (fixed id) or by mints (auto)
      const match =
        meta.pool === "auto"
          ? pools
              .filter((p) => {
                const a = p.tokenA?.mint,
                  b = p.tokenB?.mint;
                return (
                  (a === meta.baseMint && b === meta.quoteMint) ||
                  (b === meta.baseMint && a === meta.quoteMint)
                );
              })
              .sort((a, b) => (b.tvl || 0) - (a.tvl || 0))[0]
          : pools.find((p) => (p.address || p.whirlpoolAddress) === meta.pool);

      if (!match) return null;

      const whirl = match.address || match.whirlpoolAddress;

      const tokenVaultA =
        match.tokenA?.tokenVault || match.tokenVaultA || match.token_vault_a;
      const tokenVaultB =
        match.tokenB?.tokenVault || match.tokenVaultB || match.token_vault_b;

      const mintA = match.tokenA?.mint;
      const mintB = match.tokenB?.mint;
      const decA = match.tokenA?.decimals ?? guessDecimals(mintA);
      const decB = match.tokenB?.decimals ?? guessDecimals(mintB);

      const resolved: PoolMeta = {
        ...meta,
        pool: whirl ?? meta.pool,
        // adapter reads these
        // @ts-expect-error augment at runtime
        extra: { tokenVaultA, tokenVaultB, mintA, mintB, decA, decB },
      };
      cache.set(key, resolved);
      return resolved;
    } catch {
      return null;
    }
  }

  if (meta.dex === "meteora") {
    try {
      // Meteora DLMM pools
      const url = `https://dlmm-api.meteora.ag/pair/all_by_groups`;
      const data: any = await getJson(url).catch(() => null);

      if (!data?.groups) return null;

      let match: any = null;

      if (meta.pool === "auto") {
        // Search for matching token pair
        for (const group of data.groups) {
          if (!group.pairs) continue;

          const pairs = group.pairs.filter((p: any) => {
            const mintX = p.mint_x;
            const mintY = p.mint_y;
            return (
              (mintX === meta.baseMint && mintY === meta.quoteMint) ||
              (mintX === meta.quoteMint && mintY === meta.baseMint)
            );
          });

          if (pairs.length > 0) {
            // Sort by liquidity/TVL and pick the best
            match = pairs.sort(
              (a: any, b: any) =>
                (b.liquidity || b.tvl || 0) - (a.liquidity || a.tvl || 0)
            )[0];
            break;
          }
        }
      } else {
        // Search by pool address
        for (const group of data.groups) {
          if (!group.pairs) continue;
          const found = group.pairs.find((p: any) => p.address === meta.pool);
          if (found) {
            match = found;
            break;
          }
        }
      }

      if (!match) return null;

      const resolved: PoolMeta = {
        ...meta,
        pool: match.address ?? meta.pool,
        // @ts-expect-error augment at runtime
        extra: {
          mintX: match.mint_x,
          mintY: match.mint_y,
          binStep: match.bin_step,
        },
      };
      cache.set(key, resolved);
      return resolved;
    } catch (err) {
      console.warn(`Meteora resolver error for ${meta.pair}:`, err);
      return null;
    }
  }

  return null;
}

// Fallback for common mints (free + offline)
function guessDecimals(mint?: string): number {
  switch (mint) {
    case "So11111111111111111111111111111111111111112": // WSOL/SOL
      return 9;
    case "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v": // USDC
      return 6;
    case "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263": // BONK
      return 5;
    case "JUPyNwLhL7hGHNA6dtq5pvZs6yQb7ZQYuCvc8yXjotE": // JUP
      return 6;
    case "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3": // PYTH
      return 6;
    case "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm": // WIF
      return 6;
    default:
      return 9; // safe default for SOL-like
  }
}
