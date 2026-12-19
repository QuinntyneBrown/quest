import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Where the parts of the figure are drawn, for a tall rider and a short one. */
const SHAPES = {
  tall: {
    wheel: 32,
    frame: 'M60 126 L104 126 L92 96 Z M104 126 L146 92 L92 96 M146 92 L166 126',
    bars: 'M144 86 h12 q6 0 6 7',
    saddle: 'M83 92 h16',
    farLeg: 'M94 84 L118 110 L112 140',
    torso: 'M94 84 Q117 42 140 50',
    nearLeg: 'M94 84 L106 112 L100 146',
    shorts: 'M94 84 L102 104',
    arm: 'M140 50 L150 84',
    sleeve: 'M140 50 L146 60',
    head: { x: 154, y: 35 },
    helmet: 'M141 36 q2 -14 15 -14 q11 0 12 12 z',
  },
  short: {
    wheel: 30,
    frame: 'M60 126 L104 126 L92 106 Z M104 126 L146 100 L92 106 M146 100 L166 126',
    bars: 'M144 94 h12 q6 0 6 7',
    saddle: 'M83 102 h16',
    farLeg: 'M94 94 L118 113 L112 140',
    torso: 'M94 94 Q114 60 134 68',
    nearLeg: 'M94 94 L106 115 L100 146',
    shorts: 'M94 94 L102 106',
    arm: 'M134 68 L150 92',
    sleeve: 'M134 68 L140 78',
    head: { x: 148, y: 53 },
    helmet: 'M135 54 q2 -14 15 -14 q11 0 12 12 z',
  },
} as const;

/** How thick the limbs and the body are drawn, for each build. */
const WIDTHS = {
  muscular: { farLeg: 9, torso: 26, nearLeg: 9.5, shorts: 14, arm: 8, sleeve: 11 },
  slim: { farLeg: 6.5, torso: 19, nearLeg: 7, shorts: 11.5, arm: 5.5, sleeve: 8.5 },
} as const;

/**
 * A rider on their bike, drawn from a look: tall or short, muscular or slim, with the helmet
 * and the frame in one colour and the kit in another. It is a picture and hidden from
 * assistive technology; whatever shows it names the look in words beside it.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-rider-figure',
  styleUrl: './rider-figure.scss',
  templateUrl: './rider-figure.html',
})
export class RiderFigure {
  readonly height = input.required<'tall' | 'short'>();
  readonly build = input.required<'muscular' | 'slim'>();
  /** The colour of the helmet and the frame. */
  readonly helmet = input.required<string>();
  /** The colour of the kit. */
  readonly kit = input.required<string>();

  protected readonly shape = computed(() => SHAPES[this.height()]);
  protected readonly width = computed(() => WIDTHS[this.build()]);
}
