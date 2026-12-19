import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Icon } from '../icon';
import type { IconName } from '../icon/icon-paths';

/** How long a passing toast stays, in milliseconds. The stylesheet's bar runs as long. */
export const TOAST_LASTS_MS = 8000;

const ICONS: Record<'info' | 'success' | 'danger', IconName> = {
  info: 'info',
  success: 'check',
  danger: 'warning',
};

/**
 * A short notice of something that has just happened, with an optional action such as Undo.
 * It is placed in a polite live region by whatever shows it. A passing toast says `expired`
 * after eight seconds; a pointer over it, or focus inside it, holds it for as long as it is
 * there. One that reports a failure stays until it is dismissed. Its heading and text are
 * shown as text.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'toast',
    '[class.toast--info]': "tone() === 'info'",
    '[class.toast--success]': "tone() === 'success'",
    '[class.toast--danger]': "tone() === 'danger'",
    '[class.toast--held]': 'held()',
    '[attr.role]': "tone() === 'danger' ? 'alert' : null",
    '(mouseenter)': 'hold()',
    '(mouseleave)': 'release()',
    '(focusin)': 'hold()',
    '(focusout)': 'release()',
  },
  imports: [Icon],
  selector: 'qs-toast',
  styleUrl: './toast.scss',
  templateUrl: './toast.html',
})
export class Toast {
  readonly tone = input<'info' | 'success' | 'danger'>('info');
  readonly heading = input.required<string>();
  readonly text = input('');
  /** The words of the toast's action, such as "Undo"; none when it has no action. */
  readonly action = input('');

  readonly acted = output<void>();
  readonly dismissed = output<void>();
  /** The toast has been shown for as long as it stays. */
  readonly expired = output<void>();

  protected readonly icon = computed(() => ICONS[this.tone()]);
  /** Whether the toast leaves by itself. */
  protected readonly passing = computed(() => this.tone() !== 'danger');
  /** Whether a pointer or focus is holding the toast. */
  protected readonly held = signal(false);

  private timer: ReturnType<typeof setTimeout> | undefined;
  private left = TOAST_LASTS_MS;
  private since = 0;
  private holds = 0;

  constructor() {
    afterNextRender(() => this.run());
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected hold(): void {
    if (this.holds++ || !this.passing()) return;
    clearTimeout(this.timer);
    this.left = Math.max(0, this.left - (performance.now() - this.since));
    this.held.set(true);
  }

  protected release(): void {
    this.holds = Math.max(0, this.holds - 1);
    if (this.holds || !this.passing()) return;
    this.held.set(false);
    this.run();
  }

  private run(): void {
    if (!this.passing() || this.holds) return;
    this.since = performance.now();
    this.timer = setTimeout(() => this.expired.emit(), this.left);
  }
}
