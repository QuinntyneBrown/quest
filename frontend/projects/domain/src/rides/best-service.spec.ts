import { TestBed } from '@angular/core/testing';
import { RIDE_STORE, type RideSummary } from '@quest/api';
import { BestService } from './best-service';
import { IndexedDbRideStore } from './indexed-db-ride-store';

const summary = (workEnergyKj: number, endedEarly = false): RideSummary => ({
  duration: 1800,
  lapsFinished: 3,
  averagePower: 160,
  maxPower: 300,
  averageCadence: 85,
  maxCadence: 100,
  outputKj: workEnergyKj + 100,
  workEnergyKj,
  endedEarly,
  intensity: [],
});

describe('BestService', () => {
  let store: IndexedDbRideStore;
  let bests: BestService;
  let next = 0;

  const ridden = async (riderId: string, routeId: string, kj: number, endedEarly = false) => {
    const id = 'ride-' + ++next;
    await store.open({ id, riderId, routeId, sceneryId: null, startedAt: next * 1000 });
    await store.close(id, summary(kj, endedEarly));
    return id;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        IndexedDbRideStore,
        { provide: RIDE_STORE, useExisting: IndexedDbRideStore },
        BestService,
      ],
    });
    store = TestBed.inject(IndexedDbRideStore);
    bests = TestBed.inject(BestService);
  });

  it('finds the rider’s best on a route', async () => {
    await ridden('quinn', 'pyramid-30', 170);
    const best = await ridden('quinn', 'pyramid-30', 180);
    expect((await bests.bestFor('quinn', 'pyramid-30'))?.id).toBe(best);
  });

  it('compares a rider with their own rides alone', async () => {
    // L2-015 AC6
    const quinns = await ridden('quinn', 'pyramid-30', 180);
    const mayas = await ridden('maya', 'pyramid-30', 200);
    expect((await bests.bestFor('quinn', 'pyramid-30'))?.id).toBe(quinns);
    expect((await bests.bestFor('maya', 'pyramid-30'))?.id).toBe(mayas);
  });

  it('keeps the routes apart', async () => {
    await ridden('quinn', 'tabata-ladder-20', 250);
    const best = await ridden('quinn', 'pyramid-30', 180);
    expect((await bests.bestFor('quinn', 'pyramid-30'))?.id).toBe(best);
  });

  it('finds no best on a route never ridden, or never ridden to the end', async () => {
    await ridden('quinn', 'pyramid-30', 190, true);
    expect(await bests.bestFor('quinn', 'pyramid-30')).toBeNull();
    expect(await bests.bestFor('quinn', 'long-climb-45')).toBeNull();
  });

  it('leaves out a ride still under way', async () => {
    await store.open({
      id: 'open',
      riderId: 'quinn',
      routeId: 'pyramid-30',
      sceneryId: null,
      startedAt: 1,
    });
    expect(await bests.bestFor('quinn', 'pyramid-30')).toBeNull();
  });

  it('finds the rider’s best on every route at once', async () => {
    await ridden('quinn', 'pyramid-30', 170);
    const pyramid = await ridden('quinn', 'pyramid-30', 180);
    const tabata = await ridden('quinn', 'tabata-ladder-20', 118);
    await ridden('maya', 'long-climb-45', 300);
    const all = await bests.bestsFor('quinn');
    expect([...all.keys()].sort()).toEqual(['pyramid-30', 'tabata-ladder-20']);
    expect(all.get('pyramid-30')?.id).toBe(pyramid);
    expect(all.get('tabata-ladder-20')?.id).toBe(tabata);
  });
});
