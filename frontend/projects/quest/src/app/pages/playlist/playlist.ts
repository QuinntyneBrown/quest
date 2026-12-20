import { type CdkDragDrop, CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  PLAYLIST_EDITOR,
  PlaylistError,
  type PlaylistErrorCode,
  type PlaylistVideo,
  RIDER_STORE,
} from '@quest/api';
import { Alert } from '@quest/components/alert';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { TextField } from '@quest/components/text-field';
import { Toast } from '@quest/components/toast';
import { VideoRow, type VideoRowControl } from '@quest/components/video-row';
import { VideoRowSkeleton } from '@quest/components/video-row-skeleton';
import { videoAddress, videoThumbnail } from '@quest/domain/playlist';

/** Why an address was refused, in the rider's words. */
const REFUSALS: Partial<Record<PlaylistErrorCode, string>> = {
  empty: 'Paste a YouTube link to add a video.',
  'not-youtube': 'That isn’t a YouTube link. Nothing was added.',
  'bad-id': 'We couldn’t find a video in that link. Nothing was added.',
  playlist: 'Couldn’t read that playlist. Check the link and your connection.',
  'not-found': 'We couldn’t find that video on YouTube. Nothing was added.',
  private: 'That video is private or can’t be played outside YouTube. Nothing was added.',
  duplicate: 'That video is already in your playlist.',
  full: 'Your playlist is full. Remove a video to add another.',
};

/** A notice of a change, at the foot of the screen. */
interface Notice {
  /** Tells one notice from the next, so that each starts its own eight seconds. */
  readonly key: number;
  readonly tone: 'info' | 'success' | 'danger';
  readonly heading: string;
  readonly text?: string;
  /** What Undo puts back. */
  readonly undo?: { readonly video: PlaylistVideo; readonly index: number };
}

/**
 * The current rider's playlist: add a video by its YouTube address, remove videos and put them
 * in order. Every change is kept on the device at once. It needs no bike and never asks for
 * one. Titles and channel names come from YouTube and are bound as text.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Alert,
    Btn,
    CdkDrag,
    CdkDropList,
    Empty,
    Icon,
    TextField,
    Toast,
    VideoRow,
    VideoRowSkeleton,
  ],
  selector: 'qs-playlist-page',
  styleUrl: './playlist.scss',
  templateUrl: './playlist.html',
})
export class PlaylistPage {
  private readonly editor = inject(PLAYLIST_EDITOR);
  private readonly injector = inject(Injector);
  protected readonly rider = inject(RIDER_STORE).current;

  protected readonly videos = this.editor.videos;
  protected readonly failed = this.editor.failed;
  /** What is typed in the field. */
  protected readonly address = signal('');
  /** Why the last address was refused; `null` when it was not. */
  protected readonly refusal = signal<string | null>(null);
  /** Whether a video is being added. */
  protected readonly adding = signal(false);
  /** The notice shown now, if any. */
  protected readonly notice = signal<Notice | null>(null);
  /** What a screen reader is told when a video moves. */
  protected readonly moved = signal('');

  /** "6 videos · plays in this order…", or what the playlist is for while it is empty. */
  protected readonly lede = computed(() => {
    const count = this.videos()?.length ?? 0;
    return count
      ? `${count} ${count === 1 ? 'video' : 'videos'} · plays in this order during your rides. Saved on this device.`
      : 'Videos you add here play in order during your rides. Saved on this device.';
  });
  /** Whether a video is still without its title, which YouTube could not be asked for. */
  protected readonly untitled = computed(
    () => this.videos()?.some((video) => video.title === null) ?? false,
  );

  private readonly field = viewChild.required(TextField);
  private readonly rows = viewChildren(VideoRow);
  private notices = 0;

  protected readonly addressOf = videoAddress;
  protected readonly thumbnailOf = videoThumbnail;

  private readonly request = new AbortController();
  constructor() {
    inject(DestroyRef).onDestroy(() => this.request.abort());
    void this.editor.load();
  }

  protected load(): void {
    void this.editor.load();
  }

  protected async add(event: Event): Promise<void> {
    event.preventDefault();
    if (this.adding()) return;
    this.adding.set(true);
    try {
      const before = this.videos()?.length ?? 0;
      const video = await this.editor.add(this.address(), async (list) =>
        (await import('@quest/video')).readPlaylist(list, this.request.signal),
      );
      const count = (this.videos()?.length ?? 0) - before;
      this.address.set('');
      this.refusal.set(null);
      this.show({
        tone: 'info',
        heading:
          count > 1 ? count + ' videos added' : `Added “${video.title ?? videoAddress(video.id)}”`,
      });
    } catch (error) {
      const message = error instanceof PlaylistError ? REFUSALS[error.code] : undefined;
      if (message) this.refusal.set(message);
      else this.couldNotSave();
    } finally {
      this.adding.set(false);
    }
    this.field().focus();
  }

  protected async remove(video: PlaylistVideo): Promise<void> {
    try {
      const removed = await this.editor.remove(video.id);
      this.show({
        tone: 'success',
        heading: `Removed “${video.title ?? videoAddress(video.id)}”`,
        undo: removed,
      });
      // The row that held focus is gone: the next one takes it, or the field when none is left.
      this.afterRender(() => {
        const rows = this.rows();
        const next = rows[Math.min(removed.index, rows.length - 1)];
        if (next) next.focus(removed.index < rows.length ? 'up' : 'down');
        else this.field().focus();
      });
    } catch {
      this.couldNotSave();
    }
  }

  protected async undo(notice: Notice): Promise<void> {
    this.notice.set(null);
    if (!notice.undo) return;
    try {
      await this.editor.restore(notice.undo.video, notice.undo.index);
    } catch {
      this.couldNotSave();
    }
  }

  /** Moves a video to a place, and keeps focus on the control that moved it. */
  protected async move(video: PlaylistVideo, to: number, control?: VideoRowControl): Promise<void> {
    const count = this.videos()?.length ?? 0;
    if (to < 0 || to >= count) return;
    try {
      await this.editor.move(video.id, to);
    } catch {
      return this.couldNotSave();
    }
    this.moved.set(`${video.title ?? videoAddress(video.id)} is now number ${to + 1} of ${count}.`);
    if (control) this.afterRender(() => this.rows()[to]?.focus(control));
  }

  protected dropped(event: CdkDragDrop<unknown>): void {
    const video = this.videos()?.[event.previousIndex];
    if (video && event.previousIndex !== event.currentIndex)
      void this.move(video, event.currentIndex);
  }

  protected dismiss(): void {
    this.notice.set(null);
  }

  private show(notice: Omit<Notice, 'key'>): void {
    this.notice.set({ ...notice, key: ++this.notices });
  }

  private couldNotSave(): void {
    this.show({
      tone: 'danger',
      heading: 'Couldn’t save your playlist',
      text: 'Your change was not kept. Try again in a moment.',
    });
  }

  private afterRender(work: () => void): void {
    afterNextRender(work, { injector: this.injector });
  }
}
