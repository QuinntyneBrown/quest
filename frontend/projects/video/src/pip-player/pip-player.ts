import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
  signal,
  computed,
  effect,
  afterNextRender,
  Injector,
  inject,
} from '@angular/core';
import type { PlaylistVideo } from '@quest/api';
import { embed } from '../embed';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-pip-player',
  host: {
    '[class.pip-corner-top]': 'moved()',
    '[class.pip--large]': 'large()',
    '[class.pip--hidden]': 'hidden()',
  },
  styleUrl: './pip-player.scss',
  templateUrl: './pip-player.html',
})
export class PipPlayer {
  readonly videos = input.required<readonly PlaylistVideo[]>();
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('video');
  protected readonly index = signal(0);
  protected readonly current = computed(() => this.videos()[this.index()]);
  protected readonly ended = signal(false);
  protected readonly playing = signal(false);
  protected readonly progress = signal(0);
  private player?: ReturnType<typeof embed>;

  protected readonly moved = signal(false);
  protected readonly large = signal(false);
  protected readonly hidden = signal(false);
  protected readonly muted = signal(false);
  // Capture keeps the release on the grip, even over the cross-origin frame.
  // A drag, a tap and keyboard activation all snap to the other free position.
  protected capture(event: PointerEvent) {
    if (event.isPrimary && event.button === 0)
      (event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId);
  }
  protected toggle() {
    this.player?.command(this.playing() ? 'pauseVideo' : 'playVideo');
  }
  protected mute() {
    this.muted.update((value) => !value);
    this.player?.command(this.muted() ? 'mute' : 'unMute');
  }
  private readonly injector = inject(Injector);
  protected reveal(hidden: boolean, focus: HTMLButtonElement) {
    this.hidden.set(hidden);
    afterNextRender(() => focus.focus(), { injector: this.injector });
  }
  constructor() {
    effect((cleanup) => {
      const video = this.current();
      if (this.ended() || !video) return;
      this.progress.set(0);
      this.playing.set(false);
      const player = embed(
        this.host().nativeElement,
        encodeURIComponent(video.id),
        { autoplay: '1' },
        (event, info) => {
          if (event === 'onReady') {
            player.command('addEventListener', 'onStateChange');
            if (this.muted()) player.command('mute');
            player.command('playVideo');
          }
          if (event === 'onStateChange') {
            this.playing.set(info === 1);
            if (info === 0) this.select(this.index() + 1);
          }
          if (
            event === 'infoDelivery' &&
            info &&
            typeof info === 'object' &&
            'duration' in info &&
            'currentTime' in info &&
            typeof info.duration === 'number' &&
            info.duration > 0 &&
            typeof info.currentTime === 'number'
          )
            this.progress.set(info.currentTime / info.duration);
        },
      );
      this.player = player;
      cleanup(() => {
        player.dispose();
        this.player = undefined;
      });
    });
  }
  protected select(index: number) {
    this.ended.set(index >= this.videos().length);
    if (!this.ended()) this.index.set(index);
  }
}
