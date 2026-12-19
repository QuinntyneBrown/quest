/** How far the camera moves from its place, in metres: across the path and up. */
export interface Sway {
  readonly across: number;
  readonly up: number;
}

const STILL: Sway = { across: 0, up: 0 };
/** The most the camera moves: a hand's width across, less than that up. */
const ACROSS = 0.09;
const UP = 0.035;

/**
 * The camera's sway for a turn of the cranks: it leans a little from side to side once a turn,
 * as a rider does with each pair of pedal strokes, and rises and falls twice a turn. It is tied
 * to the cranks, so it stops when the pedalling does. A rider who asked for less motion gets
 * none (L2-020).
 */
export function cameraSway(crankAngle: number, reduced: boolean): Sway {
  if (reduced || !Number.isFinite(crankAngle)) return STILL;
  return { across: Math.sin(crankAngle) * ACROSS, up: Math.abs(Math.sin(crankAngle)) * UP };
}
