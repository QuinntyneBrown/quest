/** A point in the plane a leg moves in: `y` up, `z` forward, in metres. */
export interface LegPoint {
  readonly y: number;
  readonly z: number;
}

/**
 * Where the knee is, for a hip, a foot and the lengths of the thigh and the shin: the joint of
 * two bars that reach from one to the other, bent forward as a rider's knee is. A foot further
 * than the leg can reach gives a straight leg towards it; one closer than the bars' difference
 * gives the knee as far forward as it goes.
 */
export function kneeAt(hip: LegPoint, foot: LegPoint, thigh: number, shin: number): LegPoint {
  const dy = foot.y - hip.y;
  const dz = foot.z - hip.z;
  const reach = Math.hypot(dy, dz);
  if (reach === 0) return { y: hip.y, z: hip.z + thigh };
  const span = Math.min(Math.max(reach, Math.abs(thigh - shin)), thigh + shin);
  // Along the line from hip to foot, and out from it: the two sides of the thigh's triangle.
  const along = (thigh * thigh - shin * shin + span * span) / (2 * span);
  const out = Math.sqrt(Math.max(0, thigh * thigh - along * along));
  const uy = dy / reach;
  const uz = dz / reach;
  // Out from the line on the side that is forward (+z) of it.
  const [ny, nz] = uy <= 0 ? [-uz, uy] : [uz, -uy];
  const forward = nz >= 0 ? 1 : -1;
  return { y: hip.y + uy * along + ny * out * forward, z: hip.z + uz * along + nz * out * forward };
}
