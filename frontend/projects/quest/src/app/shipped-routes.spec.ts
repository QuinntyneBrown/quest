import index from '../../public/routes/index.json';
import longClimb from '../../public/routes/long-climb-45.json';
import pyramid from '../../public/routes/pyramid-30.json';
import sprintSixes from '../../public/routes/sprint-sixes-25.json';
import tabataLadder from '../../public/routes/tabata-ladder-20.json';
import thresholdSteps from '../../public/routes/threshold-steps-40.json';
import type { Route } from '@quest/api';
import { RouteTimeline, validateRoute } from '@quest/domain/engine';

// The routes shipped with Quest, and the length each one's name promises, in minutes.
const SHIPPED: [unknown, number][] = [
  [pyramid, 30],
  [tabataLadder, 20],
  [sprintSixes, 25],
  [thresholdSteps, 40],
  [longClimb, 45],
];

describe('the routes shipped with Quest', () => {
  it('are the ones the index lists, in its order', () => {
    expect(index.routes).toEqual(SHIPPED.map(([route]) => (route as Route).id));
  });

  it.each(SHIPPED)('pass validation and run for the minutes in their name', (route, minutes) => {
    // L2-004 AC3
    expect(validateRoute(route)).toBeNull();
    expect(RouteTimeline.of(route as Route).length).toBe(minutes * 60);
  });
});
