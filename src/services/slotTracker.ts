import { Connection } from "@solana/web3.js";

export class SlotTracker {
  private conn: Connection;
  private currentSlot = 0;
  private slotTs = new Map<number, number>(); // slot -> first-seen timestamp (ms)
  private subId: number | null = null;
  private keep = 512; // keep last N slots

  constructor(conn: Connection) {
    this.conn = conn;
  }

  start() {
    if (this.subId !== null) return;
    this.subId = this.conn.onSlotChange((ev) => {
      this.currentSlot = Math.max(this.currentSlot, ev.slot);
      const now = Date.now();
      if (!this.slotTs.has(ev.slot)) this.slotTs.set(ev.slot, now);
      // prune old slots
      if (this.slotTs.size > this.keep) {
        const min = ev.slot - this.keep;
        for (const s of Array.from(this.slotTs.keys())) if (s < min) this.slotTs.delete(s);
      }
    });
  }

  stop() {
    if (this.subId !== null) {
      this.conn.removeSlotChangeListener(this.subId);
      this.subId = null;
    }
  }

  getCurrentSlot(): number { return this.currentSlot; }
  getSlotFirstSeenMs(slot: number): number | undefined { return this.slotTs.get(slot); }
}
