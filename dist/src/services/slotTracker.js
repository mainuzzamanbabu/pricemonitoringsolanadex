export class SlotTracker {
    constructor(conn) {
        this.currentSlot = 0;
        this.slotTs = new Map(); // slot -> first-seen timestamp (ms)
        this.subId = null;
        this.keep = 512; // keep last N slots
        this.conn = conn;
    }
    start() {
        if (this.subId !== null)
            return;
        this.subId = this.conn.onSlotChange((ev) => {
            this.currentSlot = Math.max(this.currentSlot, ev.slot);
            const now = Date.now();
            if (!this.slotTs.has(ev.slot))
                this.slotTs.set(ev.slot, now);
            // prune old slots
            if (this.slotTs.size > this.keep) {
                const min = ev.slot - this.keep;
                for (const s of Array.from(this.slotTs.keys()))
                    if (s < min)
                        this.slotTs.delete(s);
            }
        });
    }
    stop() {
        if (this.subId !== null) {
            this.conn.removeSlotChangeListener(this.subId);
            this.subId = null;
        }
    }
    getCurrentSlot() { return this.currentSlot; }
    getSlotFirstSeenMs(slot) { return this.slotTs.get(slot); }
}
//# sourceMappingURL=slotTracker.js.map