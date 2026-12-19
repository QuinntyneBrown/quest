/** A point in the scenery, in metres: `y` is up. */
export interface PathPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Where the rider is on the path, and which way they face. */
export interface Pose extends PathPoint {
  /** The direction of travel as an angle about the up axis, in radians: 0 faces +z. */
  readonly heading: number;
}

/** How many straight pieces each stretch between two control points is drawn with. */
const PIECES = 24;

/** A point on a Catmull-Rom spline through `p1` and `p2`, at `t` from 0 to 1. */
function spline(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (p2 - p0) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (3 * p1 - p0 - 3 * p2 + p3) * t3)
  );
}

/**
 * The way through a scenery: a closed, smooth curve through its control points. A scenery is a
 * place to ride through, not a course, so the path has no end: `pose(distance)` takes any
 * distance round the loop as often as it goes (L2-008 AC1).
 */
export class ScenePath {
  /** The curve as points close together, the last being the first again. */
  private readonly points: PathPoint[] = [];
  /** How far along the path each of those points is. */
  private readonly along: number[] = [0];

  /** The length of one loop, in metres. */
  readonly length: number;

  constructor(controls: readonly PathPoint[]) {
    if (controls.length < 3) throw new RangeError('A path needs at least three points to loop');
    const count = controls.length;
    const at = (index: number) => controls[((index % count) + count) % count];
    for (let index = 0; index < count; index++) {
      const [p0, p1, p2, p3] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
      for (let piece = 0; piece < PIECES; piece++) {
        const t = piece / PIECES;
        this.points.push({
          x: spline(p0.x, p1.x, p2.x, p3.x, t),
          y: spline(p0.y, p1.y, p2.y, p3.y, t),
          z: spline(p0.z, p1.z, p2.z, p3.z, t),
        });
      }
    }
    this.points.push(this.points[0]);
    for (let index = 1; index < this.points.length; index++) {
      const from = this.points[index - 1];
      const to = this.points[index];
      this.along.push(
        this.along[index - 1] + Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z),
      );
    }
    this.length = this.along[this.along.length - 1];
  }

  /** The position and heading `distance` metres along the path, round the loop as needed. */
  pose(distance: number): Pose {
    const wrapped = Number.isFinite(distance)
      ? ((distance % this.length) + this.length) % this.length
      : 0;
    // The piece of the path this distance falls in, by halving.
    let low = 0;
    let high = this.along.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.along[middle] <= wrapped) low = middle;
      else high = middle;
    }
    const from = this.points[low];
    const to = this.points[high];
    const span = this.along[high] - this.along[low];
    const t = span > 0 ? (wrapped - this.along[low]) / span : 0;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      z: from.z + (to.z - from.z) * t,
      heading: Math.atan2(to.x - from.x, to.z - from.z),
    };
  }
}
