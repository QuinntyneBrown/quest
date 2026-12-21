import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { BtnRound } from '@quest/components/btn-round';

@Component({
  selector: 'qs-fullscreen',
  imports: [BtnRound],
  templateUrl: './fullscreen.html',
  styleUrl: './fullscreen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:fullscreenchange)': 'sync()' },
})
export class Fullscreen {
  readonly compact = input(true);
  private readonly doc = inject(DOCUMENT);
  protected readonly available = this.doc.fullscreenEnabled;
  protected readonly active = signal(this.doc.fullscreenElement === this.doc.documentElement);
  protected readonly label = computed(() => (this.active() ? 'Exit fullscreen' : 'Fullscreen'));

  protected sync(): void {
    this.active.set(this.doc.fullscreenElement === this.doc.documentElement);
  }

  protected async toggle(): Promise<void> {
    try {
      if (this.active()) await this.doc.exitFullscreen();
      else await this.doc.documentElement.requestFullscreen();
    } catch {
      // Permission can be refused. Keep the action available for another gesture.
      this.sync();
    }
  }
}
