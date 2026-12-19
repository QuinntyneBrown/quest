import { CdkDragHandle } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Btn } from '../btn';
import { Icon } from '../icon';

/** A control of the row that can take focus after the row has moved. */
export type VideoRowControl = 'handle' | 'up' | 'down';

/**
 * A video in a playlist: its place, picture, title and channel, a handle to drag it by, and
 * buttons to move it up, move it down and remove it. The title and the channel come from
 * YouTube and are shown as text. A video whose title is not known yet shows its address. The
 * handle is for a pointer; the arrow keys on it, and the buttons, move the video by keyboard.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'video-row' },
  imports: [Btn, CdkDragHandle, Icon],
  selector: 'li[qs-video-row]',
  styleUrl: './video-row.scss',
  templateUrl: './video-row.html',
})
export class VideoRow {
  /** The video's title; `null` while it is not known. */
  readonly videoTitle = input.required<string | null>();
  /** The name of the video's channel; `null` while it is not known. */
  readonly channel = input.required<string | null>();
  /** The video's address, shown in place of a title that is not known. */
  readonly address = input.required<string>();
  /** The address of the video's picture. */
  readonly thumbnail = input.required<string>();
  /** Whether it is the first of the list, which cannot move up. */
  readonly first = input(false);
  /** Whether it is the last of the list, which cannot move down. */
  readonly last = input(false);

  readonly up = output<void>();
  readonly down = output<void>();
  readonly remove = output<void>();

  /** What the video is called on the row and in its buttons' names. */
  protected readonly name = computed(() => this.videoTitle() ?? this.address());
  protected readonly meta = computed(
    () => this.channel() ?? (this.videoTitle() === null ? 'Title shows when online' : ''),
  );
  /** The picture that could not be fetched, so that its place is drawn without it. */
  private readonly missing = signal<string | null>(null);
  protected readonly pictured = computed(() => this.missing() !== this.thumbnail());

  private readonly handle = viewChild.required<string, ElementRef<HTMLElement>>('handle', {
    read: ElementRef,
  });
  private readonly upButton = viewChild.required<string, ElementRef<HTMLElement>>('upButton', {
    read: ElementRef,
  });
  private readonly downButton = viewChild.required<string, ElementRef<HTMLElement>>('downButton', {
    read: ElementRef,
  });

  /**
   * Moves keyboard focus to one of the row's controls, as after the row has moved. A button
   * that the move has disabled passes focus to the other one.
   */
  focus(control: VideoRowControl): void {
    const wanted =
      control === 'handle'
        ? this.handle()
        : control === 'up' && !this.first()
          ? this.upButton()
          : control === 'down' && !this.last()
            ? this.downButton()
            : control === 'up'
              ? this.downButton()
              : this.upButton();
    wanted.nativeElement.focus();
  }

  protected pictureFailed(): void {
    this.missing.set(this.thumbnail());
  }

  protected moveUp(event?: Event): void {
    event?.preventDefault();
    if (!this.first()) this.up.emit();
  }

  protected moveDown(event?: Event): void {
    event?.preventDefault();
    if (!this.last()) this.down.emit();
  }
}
