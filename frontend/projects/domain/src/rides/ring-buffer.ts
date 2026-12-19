/**
 * A window of the latest values: it holds at most `capacity` of them and drops the oldest, so
 * what it holds never grows however long a ride is.
 */
export class RingBuffer<T> {
  private readonly values: T[];
  private next = 0;
  private held = 0;

  constructor(private readonly capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1)
      throw new RangeError('A ring buffer holds at least one value');
    this.values = new Array<T>(capacity);
  }

  /** How many values it holds now. */
  get length(): number {
    return this.held;
  }

  push(value: T): void {
    this.values[this.next] = value;
    this.next = (this.next + 1) % this.capacity;
    this.held = Math.min(this.held + 1, this.capacity);
  }

  /** The values held, oldest first. */
  toArray(): T[] {
    const start = (this.next - this.held + this.capacity) % this.capacity;
    return Array.from(
      { length: this.held },
      (_, index) => this.values[(start + index) % this.capacity],
    );
  }

  clear(): void {
    this.values.fill(undefined as T);
    this.next = 0;
    this.held = 0;
  }
}
