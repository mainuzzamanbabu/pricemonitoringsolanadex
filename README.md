# Solana Atomic Arbitrage Monitor (Cross-DEX 2-Leg)

Real-time arbitrage detection across Orca and Raydium DEXes on Solana.

## 🎯 What This Does

Monitors SOL/USDC prices across multiple DEXes and detects profitable arbitrage opportunities:

- **Buy** on the cheaper DEX
- **Sell** on the more expensive DEX
- **Profit** from the price difference

## ✅ Current Status

### Working:

- ✅ **Orca monitoring**: WebSocket updates with 330-450ms latency
- ✅ **Raydium monitoring**: Provides reference prices (updates when pool has trades)
- ✅ **Arbitrage detection**: Finding 0.08-0.15% spread opportunities
- ✅ **Slot tracking**: Ensures price freshness
- ✅ **Multi-DEX support**: Ready for Meteora, Phoenix, etc.

### Performance:

- **Latency**: 400-700ms (normal for free RPC endpoints)
- **Update Frequency**: Orca updates every 1-3 slots
- **Opportunities Detected**: Yes, with typical spreads of 0.05-0.20%

## 📊 Key Features

1. **WebSocket-Based Monitoring**: Real-time price updates from DEX pools
2. **Atomic Execution Ready**: Framework for single-transaction arbitrage
3. **Slot-Based Freshness**: Filters stale prices to avoid losses
4. **Multi-Pair Support**: Easily add more trading pairs
5. **Extensible Architecture**: Simple to add new DEXes

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run the monitor
npm run dev
```

You should see output like:

```
� SOL/USDC | orca     | $185.302633 | slot=374130751 | evt=350ms
💰 ARBITRAGE OPPORTUNITY!
   SOL/USDC: BUY @ ORCA $185.302633 → SELL @ RAYDIUM $185.470257
   Spread: 0.0905% | Size: 0.1389 | Profit: ~$0.0043
```

## 📁 Project Structure

```
src/
├── services/
│   ├── dex/
│   │   ├── orcaAdapter.ts      # Orca Whirlpool monitoring
│   │   ├── raydiumAdapter.ts   # Raydium AMM monitoring
│   │   ├── meteoraAdapter.ts   # Meteora DLMM (WIP)
│   │   └── pumpswapAdapter.ts  # Future DEX (commented)
│   ├── poolRegistry.ts         # Pool addresses & configuration
│   ├── directDexMonitor.ts     # Main monitoring orchestrator
│   ├── opportunityEngine.ts    # Arbitrage detection logic
│   ├── slotTracker.ts          # Solana slot tracking
│   └── execute.ts              # Atomic execution (TODO)
└── test-realtime-monitor.ts    # Main entry point
```

## 🔧 Configuration

Edit `src/services/poolRegistry.ts` to add/modify pools:

```typescript
{
  pair: "SOL/USDC",
  dex: "orca",
  pool: "Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE",
  baseMint: "So11111111111111111111111111111111111111112",
  quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  feeBps: 30,
}
```

Edit `src/services/config.ts` for RPC and trading parameters:

```typescript
export const FREE_RPC_PRIMARY = {
  http: "https://solana-rpc.publicnode.com",
  ws: "wss://solana-rpc.publicnode.com",
};

export const DEFAULT_TRADE = {
  minProfitLamports: 20_000, // Minimum profit threshold
  maxNotionalUSD: 50, // Max trade size
};
```

## 📚 Documentation

- **[PROJECT_STATUS.md](./PROJECT_STATUS.md)** - Current status and next steps
- **[DIRECT_ANSWERS.md](./DIRECT_ANSWERS.md)** - FAQ and common questions
- **[UNDERSTANDING_RAYDIUM.md](./UNDERSTANDING_RAYDIUM.md)** - Why Raydium updates slowly
- **[LATENCY_ANALYSIS.md](./LATENCY_ANALYSIS.md)** - Performance deep-dive

## 🎓 Important Notes

### About Raydium Updates

**Q: Why does Raydium show the same price repeatedly?**

**A**: This is NORMAL! Raydium monitors vault accounts which only update when swaps happen. Low-volume pools may not have trades for 10-30 seconds. This doesn't hurt arbitrage detection - you only need one fast DEX (Orca) to trigger opportunities.

### About Latency

**Q: Is 400-700ms latency too slow?**

**A**: For free RPC endpoints, this is expected and acceptable because:

- Arbitrage opportunities typically last 3-10 seconds
- You're doing cross-DEX arbitrage, not latency arbitrage
- Competition is less fierce at these timescales
- Atomic execution prevents front-running

To get sub-200ms latency, upgrade to paid RPC (Helius, Triton, QuickNode: ~$50/month).

### About "Triangular Arbitrage"

This bot does **2-leg cross-DEX arbitrage**, not triangular:

- **2-leg**: Buy DEX A → Sell DEX B (simpler, more frequent)
- **3-leg**: Token A → Token B → Token C → Token A (complex, rare)

2-leg is recommended for most users.

## 🚀 Next Steps

### Phase 1: Validate (Recommended First)

1. ✅ Monitoring works
2. ⬜ Test atomic execution with 0.1 SOL
3. ⬜ Verify profit > gas fees
4. ⬜ Run for 24 hours, track opportunities

### Phase 2: Expand

1. Add more pairs: BONK/SOL, JUP/USDC, WIF/USDC
2. Fix Meteora adapter for 3rd DEX
3. Lower profit threshold to find more opportunities

### Phase 3: Optimize (When Profitable)

1. Upgrade to paid RPC
2. Add Jupiter API integration
3. Deploy closer to RPC servers

## ⚠️ Disclaimer

This is educational/experimental code. Trading involves risk:

- Start with small amounts (0.1-1 SOL)
- Test thoroughly before scaling
- Understand gas costs and slippage
- Competition from professional bots is fierce

## 🤝 Contributing

This is a learning project. Feel free to:

- Add new DEX adapters
- Improve latency optimizations
- Add more trading pairs
- Share performance results

## 📝 License

MIT - Use at your own risk
