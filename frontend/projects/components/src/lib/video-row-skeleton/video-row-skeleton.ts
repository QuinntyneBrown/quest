import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The outline of a video row while the playlist is read. It says nothing to a screen reader. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'video-row', 'aria-hidden': 'true' },
  selector: 'li[qs-video-row-skeleton]',
  styleUrl: './video-row-skeleton.scss',
  templateUrl: './video-row-skeleton.html',
})
export class VideoRowSkeleton {}
