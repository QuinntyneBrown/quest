import { RingBuffer } from './ring-buffer';

describe('RingBuffer', () => {
  it('keeps what it is given, in order, up to its size', () => {
    const buffer = new RingBuffer<number>(3);
    expect(buffer.toArray()).toEqual([]);
    buffer.push(1);
    buffer.push(2);
    expect(buffer.toArray()).toEqual([1, 2]);
    expect(buffer.length).toBe(2);
  });

  it('drops the oldest once it is full', () => {
    const buffer = new RingBuffer<number>(3);
    for (let value = 1; value <= 10; value++) buffer.push(value);
    expect(buffer.toArray()).toEqual([8, 9, 10]);
    expect(buffer.length).toBe(3);
  });

  it('is empty again once it is cleared', () => {
    const buffer = new RingBuffer<number>(3);
    for (let value = 1; value <= 5; value++) buffer.push(value);
    buffer.clear();
    expect(buffer.toArray()).toEqual([]);
    buffer.push(6);
    expect(buffer.toArray()).toEqual([6]);
  });

  it('refuses a size that holds nothing', () => {
    expect(() => new RingBuffer(0)).toThrow(RangeError);
  });
});
