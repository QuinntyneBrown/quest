import { TestBed } from '@angular/core/testing';
import { BIKE_LINK, CLOCK } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { provideBikeLink } from './provide-bike-link';
import { SimulatedBikeLink } from './simulated-bike-link';

describe('provideBikeLink', () => {
  const linkFor = (search: string) => {
    TestBed.configureTestingModule({
      providers: [{ provide: CLOCK, useValue: new FakeClock() }, provideBikeLink(search)],
    });
    return TestBed.inject(BIKE_LINK, null, { optional: true });
  };

  it.each(['?simulate', '?x=1&simulate', '?simulate=1'])(
    'binds the simulated bike when the app opens with %s',
    (search) => {
      expect(linkFor(search)).toBeInstanceOf(SimulatedBikeLink);
    },
  );

  it('does not bind the simulated bike otherwise', () => {
    expect(linkFor('?simulated=1')).toBeNull();
  });
});
