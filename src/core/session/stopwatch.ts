/** Measures active play time; paused time is not counted. */
export class Stopwatch {
  private accumulated = 0;
  private startedAt: number | null = null;

  private now(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  start(): void {
    this.accumulated = 0;
    this.startedAt = this.now();
  }

  pause(): void {
    if (this.startedAt != null) {
      this.accumulated += this.now() - this.startedAt;
      this.startedAt = null;
    }
  }

  resume(): void {
    if (this.startedAt == null) this.startedAt = this.now();
  }

  get running(): boolean {
    return this.startedAt != null;
  }

  elapsed(): number {
    return this.accumulated + (this.startedAt != null ? this.now() - this.startedAt : 0);
  }
}
