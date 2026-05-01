export class DedupeCache {
  private readonly ttlMs: number;
  private readonly seen = new Map<string, number>();

  constructor(ttlMs: number) {
    this.ttlMs = ttlMs;
  }

  isDuplicate(id: string): boolean {
    const now = Date.now();
    const lastSeen = this.seen.get(id);

    if (lastSeen && now - lastSeen < this.ttlMs) {
      return true;
    }

    this.seen.set(id, now);
    this.cleanup(now);
    return false;
  }

  private cleanup(now: number) {
    for (const [key, value] of this.seen.entries()) {
      if (now - value > this.ttlMs) {
        this.seen.delete(key);
      }
    }
  }
}
