import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
  signal,
  computed,
  effect,
} from '@angular/core';
import type { PlaylistVideo } from '@quest/api';
import { embed } from '../embed';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-pip-player',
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
