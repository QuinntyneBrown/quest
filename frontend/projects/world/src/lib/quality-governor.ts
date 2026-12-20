/** A frame on time at 60 frames a second, in milliseconds. */
export const FRAME_BUDGET_MS = 1000 / 60;
/** The lowest tier of quality; 0 is the best. */
export const LOWEST_TIER = 3;

/** How long frames are watched before quality is judged. */
const WINDOW_MS = 2000;
/** How long there must be room to spare before quality is raised. */
const STEADY_MS = 10_000;
/** The share of the budget a frame must fit in for there to be room to spare. */
const HEADROOM = 0.75;

/**
 * Keeps the scene on time. It is told how long each frame took and watches them two seconds at
 * a time: when the middle frame of a window is over budget it steps the quality down one tier,
 * before frames are dropped for long; when the middle frame has stayed within three quarters of
 * the budget for ten seconds it steps back up one tier. After any step it starts watching
 * afresh, so one slow moment is not counted twice. Tier 0 is the best and tier 3 the lowest.
 */
export class QualityGovernor {
  private window: number[] = [];
  private windowMs = 0;
  private steadyMs = 0;
  private level = 0;

  /** The tier to draw at now: 0 is the best, 3 the lowest. */
  get tier(): number {
    return this.level;
  }

  /**
   * Takes one frame's time, in milliseconds. It returns the tier to draw at from now on, which
   * differs from the last only when a window has just been judged.
   */
  frame(ms: number): number {
    // A frame after the tab was hidden, or a first frame, says nothing about the device.
    if (!Number.isFinite(ms) || ms <= 0 || ms > 1000) return this.level;
    this.window.push(ms);
    this.windowMs += ms;
    if (this.windowMs < WINDOW_MS) return this.level;

    const sorted = [...this.window].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const watched = this.windowMs;
    this.window = [];
    this.windowMs = 0;
    // Chromium quantises frame timestamps. At 60 Hz two frames in three can read 16.7.
    if (Math.round(median * 10) > Math.round(FRAME_BUDGET_MS * 10)) {
      this.steadyMs = 0;
      if (this.level < LOWEST_TIER) this.level++;
    } else if (median <= FRAME_BUDGET_MS * HEADROOM) {
      this.steadyMs += watched;
      if (this.steadyMs >= STEADY_MS && this.level > 0) {
        this.level--;
        this.steadyMs = 0;
      }
    } else {
      // On time, with no room to spare: stay as it is, and start counting room again.
      this.steadyMs = 0;
    }
    return this.level;
  }
}

/** What a tier draws with. */
export interface QualitySettings {
  /** The most device pixels drawn for each CSS pixel. */
  readonly pixelRatio: number;
  /** The share of the scenery's distance that is drawn. */
  readonly distance: number;
}

/**
 * What each tier costs the picture: resolution first, since it is missed least, then distance.
 * There are no shadows to give up: the sceneries' light is baked.
 */
export const QUALITY_TIERS: readonly QualitySettings[] = [
  { pixelRatio: 1.5, distance: 1 },
  { pixelRatio: 1.2, distance: 1 },
  { pixelRatio: 1, distance: 0.8 },
  { pixelRatio: 0.75, distance: 0.6 },
];
