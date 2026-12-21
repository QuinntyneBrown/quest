import { Fullscreen } from '../../fullscreen/fullscreen';
import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RIDE_ENGINE } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Icon } from '@quest/components/icon';
import { RideSheet } from '@quest/components/ride-sheet';
import { formatClock, rideReadout } from '@quest/domain/engine';

/** Dismissing the pause sheet resumes the ride. */
export type PauseResult = 'end' | 'disconnect' | undefined;

const KIND_WORDS = {
  'warm-up': 'Warm-up',
  work: 'Work',
  recovery: 'Recovery',
  'cool-down': 'Cool-down',
} as const;

/**
 * The sheet over a paused ride: where the ride stopped, Resume and End ride. The ride is
 * already paused when it opens. End ride and Disconnect both ask for confirmation.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ride-veil' },
  imports: [Fullscreen, Btn, Icon, RideSheet],
  selector: 'qs-pause-dialog',
  styleUrl: './pause.scss',
  templateUrl: './pause.html',
})
export class PauseDialog {
  private readonly ref = inject<DialogRef<PauseResult>>(DialogRef);
  private readonly engine = inject(RIDE_ENGINE);

  /** Where the ride stopped. */
  protected readonly facts = computed(() => {
    const elapsed = this.engine.elapsed();
    const readout = rideReadout(this.engine.entries(), elapsed);
    if (!readout) return null;
    return {
      kind: KIND_WORDS[readout.entry.kind],
      segmentLeft: formatClock(readout.segmentLeft),
      lap: readout.lap.replace(/^Lap /, ''),
      rideTime: formatClock(elapsed),
    };
  });

  protected resume(): void {
    this.ref.close();
  }

  protected disconnect(): void {
    this.ref.close('disconnect');
  }

  protected end(): void {
    this.ref.close('end');
  }
}
