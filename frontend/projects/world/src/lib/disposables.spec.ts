import { Disposables } from './disposables';

describe('Disposables', () => {
  it('gives back what it is given, to use where it is made', () => {
    const disposables = new Disposables();
    const thing = { dispose: () => undefined, name: 'geometry' };
    expect(disposables.add(thing)).toBe(thing);
    expect(disposables.size).toBe(1);
  });

  it('disposes everything it holds, last made first', () => {
    const disposables = new Disposables();
    const order: string[] = [];
    for (const name of ['geometry', 'material', 'renderer'])
      disposables.add({ dispose: () => order.push(name) });
    disposables.disposeAll();
    expect(order).toEqual(['renderer', 'material', 'geometry']);
  });

  it('holds nothing afterwards, and disposes nothing twice', () => {
    const disposables = new Disposables();
    let calls = 0;
    disposables.add({ dispose: () => calls++ });
    disposables.disposeAll();
    disposables.disposeAll();
    expect(calls).toBe(1);
    expect(disposables.size).toBe(0);
  });

  it('disposes the rest when one thing fails', () => {
    const disposables = new Disposables();
    const order: string[] = [];
    disposables.add({ dispose: () => order.push('first') });
    disposables.add({
      dispose: () => {
        throw new Error('lost context');
      },
    });
    disposables.add({ dispose: () => order.push('last') });
    expect(() => disposables.disposeAll()).not.toThrow();
    expect(order).toEqual(['last', 'first']);
  });
});
