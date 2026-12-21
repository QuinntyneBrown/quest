import { Fullscreen } from '../../fullscreen/fullscreen';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RIDE_ENGINE } from '@quest/api';
import { Icon } from '@quest/components/icon';
import { rideReadout } from '@quest/domain/engine';
import { FullMap } from '@quest/world/map';

/** What the full map is opened with. */
export interface FullMapData {
  /** The place's name. */
  readonly place: string;
  /** The folder of the scenery's files. */
  readonly assets: string;
  /** Gives how far the rider has moved through the scenery, in metres, when asked. */
  readonly distance: () => number;
}

/**
 * The full map over the ride: the whole loop, the part ridden this lap, the rider, the lap of
 * the route and the place's name. The ride goes on behind it. The CDK Dialog traps focus and
 * closes it on Escape; a press on the dimmed ride outside it, or its close button, closes it
 * too, and focus returns to the map that opened it.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ride-veil', '(click)': 'pressed($event)' },
  imports: [Fullscreen, FullMap, Icon],
  selector: 'qs-full-map-dialog',
  styleUrl: './full-map.scss',
  templateUrl: './full-map.html',
})
export class FullMapDialog {
  private readonly ref = inject<DialogRef<void>>(DialogRef);
  private readonly engine = inject(RIDE_ENGINE);
  protected readonly data = inject<FullMapData>(DIALOG_DATA);

  /** The lap of the route, as the cockpit says it; empty before a ride. */
  protected readonly lap = computed(
    () => rideReadout(this.engine.entries(), this.engine.elapsed())?.lap ?? '',
  );

  protected close(): void {
    this.ref.close();
  }

  /** A press on the dimmed ride, outside the map, closes it. */
  protected pressed(event: Event): void {
    if (event.target === event.currentTarget) this.close();
  }
}
