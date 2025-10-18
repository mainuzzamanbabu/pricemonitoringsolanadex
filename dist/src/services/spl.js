// src/services/spl.ts
// SPL Token account layout: amount is u64 LE at byte offset 64
export function parseSplTokenAmountLE(buf) {
    // Safety: SPL token accounts are 165 bytes; guard small inputs
    if (buf.length < 72)
        return 0n;
    // Node Buffer supports readBigUInt64LE
    return buf.readBigUInt64LE(64);
}
//# sourceMappingURL=spl.js.map