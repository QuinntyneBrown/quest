import { TestBed } from '@angular/core/testing';
import { RIDER_STORE, RIDE_STORE, type Rider, type RideSummary } from '@quest/api';
import { IndexedDbRideStore } from './indexed-db-ride-store';
import { LeaderboardService } from './leaderboard-service';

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
const rider = (id: string): Rider => ({
  id,
  name: id,
  lookId: null,
  sceneryId: null,
  createdAt: 0,
});

describe('LeaderboardService', () => {
  let store: IndexedDbRideStore;
  let board: LeaderboardService;
  let next = 0;

  const ridden = async (
    riderId: string,
    kj: number,
    more: { early?: boolean; routeId?: string } = {},
  ) => {
    const id = 'ride-' + ++next;
    await store.open({
      id,
      riderId,
      routeId: more.routeId ?? 'pyramid-30',
      sceneryId: null,
      startedAt: next * 1000,
    });
    await store.close(id, summary(kj, more.early));
    return id;
  };
  const places = async (options?: { excludingRideId?: string }) =>
    (await board.forRoute('pyramid-30', options)).map(
      (entry) => `${entry.place} ${entry.rider.id}`,
    );

  beforeEach(() => {
    next = 0;
    TestBed.configureTestingModule({
      providers: [
        IndexedDbRideStore,
        { provide: RIDE_STORE, useExisting: IndexedDbRideStore },
        {
          provide: RIDER_STORE,
          useValue: { list: async () => ['quinn', 'maya', 'dev', 'sam'].map(rider) },
        },
        LeaderboardService,
      ],
    });
    store = TestBed.inject(IndexedDbRideStore);
    board = TestBed.inject(LeaderboardService);
  });

  it('lists nobody on a route nobody has finished', async () => {
    await ridden('quinn', 200, { early: true });
    expect(await places()).toEqual([]);
  });

  it('lists each rider once, by their best, highest first', async () => {
    // L2-031 AC1
    await ridden('quinn', 170);
    const quinns = await ridden('quinn', 182);
    await ridden('maya', 196.4);
    await ridden('maya', 150);
    const entries = await board.forRoute('pyramid-30');
    expect(entries.map((entry) => `${entry.place} ${entry.rider.id}`)).toEqual([
      '1 maya',
      '2 quinn',
    ]);
    expect(entries[1].best.id).toBe(quinns);
    expect(entries[1].best.summary.workEnergyKj).toBe(182);
  });

  it('leaves out a rider who has never finished the route', async () => {
    // L2-031 AC2
    await ridden('quinn', 182);
    await ridden('sam', 250, { early: true });
    await ridden('dev', 300, { routeId: 'tabata-ladder-20' });
    expect(await places()).toEqual(['1 quinn']);
  });

  it('ranks riders with the same best by who set it first', async () => {
    // L2-031 AC3
    await ridden('dev', 182);
    await ridden('quinn', 182);
    expect(await places()).toEqual(['1 dev', '2 quinn']);
  });

  it('gives the leaderboard as it stood before a ride', async () => {
    // L2-031 AC4: the place before and after a new best
    await ridden('quinn', 108);
    await ridden('maya', 120);
    await ridden('dev', 140);
    const latest = await ridden('quinn', 132);
    expect(await places()).toEqual(['1 dev', '2 quinn', '3 maya']);
    expect(await places({ excludingRideId: latest })).toEqual(['1 dev', '2 maya', '3 quinn']);
  });

  it('takes a rider off the leaderboard when their only finished ride is left out', async () => {
    await ridden('maya', 120);
    const only = await ridden('quinn', 132);
    expect(await places({ excludingRideId: only })).toEqual(['1 maya']);
  });
});
