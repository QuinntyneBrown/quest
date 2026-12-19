import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * The intensity control, drawn as a thermometer: a tube of levels that fills from the bottom,
 * a bulb with the level's number, and a button to raise and one to lower it. The tube is a
 * slider: the arrow keys and the buttons ask for a step up or down, and Home and End, a tap on
 * a level and a drag along it ask for a level. The colour runs from cool to hot, and the number
 * always shows, so the level is never colour alone.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'thermo cockpit-panel',
    role: 'region',
    'aria-label': 'Intensity',
    '[attr.data-moving]': "tip() ? '' : null",
  },
  imports: [Icon],
  selector: 'qs-intensity',
  styleUrl: './intensity.scss',
  templateUrl: './intensity.html',
})
export class Intensity {
  readonly level = input.required<number>();
  readonly min = input(1);
  readonly max = input(10);
  /** What a change just made will do, shown beside the control for a moment; `null` for none. */
  readonly tip = input<string | null>(null);
  /** The rider asks for a level: by a tap, a drag, Home or End. */
  readonly levelChange = output<number>();
  /**
   * The rider asks for one level more, or one less: by the buttons or the arrow keys. These are
   * steps, not levels, so that two presses in quick succession count as two, even before the
   * first has been drawn.
   */
  readonly raise = output<void>();
  readonly lower = output<void>();

  private readonly tube = viewChild.required<ElementRef<HTMLElement>>('tube');
  private dragging = false;

  /** The levels of the tube, lowest first; the tube draws them bottom up. */
  protected readonly levels = computed(() =>
    Array.from({ length: this.max() - this.min() + 1 }, (_, index) => this.min() + index),
  );

  protected ask(level: number): void {
    this.levelChange.emit(Math.min(this.max(), Math.max(this.min(), level)));
  }

  protected onKey(event: KeyboardEvent): void {
    const keys: Record<string, () => void> = {
      ArrowUp: () => this.raise.emit(),
      ArrowRight: () => this.raise.emit(),
      ArrowDown: () => this.lower.emit(),
      ArrowLeft: () => this.lower.emit(),
      Home: () => this.levelChange.emit(this.min()),
      End: () => this.levelChange.emit(this.max()),
    };
    const act = keys[event.key];
    if (!act) return;
    event.preventDefault();
    act();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.dragging = true;
    this.tube().nativeElement.setPointerCapture?.(event.pointerId);
    this.askAt(event.clientY);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.dragging) this.askAt(event.clientY);
  }

  protected onPointerUp(): void {
    this.dragging = false;
  }

  /** Asks for the level drawn at this height of the tube: the bottom is the lowest. */
  private askAt(clientY: number): void {
    const { top, height } = this.tube().nativeElement.getBoundingClientRect();
    if (!height) return;
    const share = 1 - (clientY - top) / height;
    const count = this.levels().length;
    this.ask(this.min() + Math.min(count - 1, Math.max(0, Math.floor(share * count))));
  }
}
