import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RIDER_STORE, SCENERY_CATALOG, type Scenery } from '@quest/api';
import { BackLink } from '@quest/components/back-link';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { OptionCard } from '@quest/components/option-card';
import { routeSummary } from '@quest/domain/engine';
import { resolveScenery } from '@quest/domain/scenery';
import { NextRide } from '../../ride/next-ride';

/**
 * The scenery page: the sceneries shipped with Quest as cards, one of them chosen. A choice is
 * kept for the rider at once and used by their next ride; it changes nothing about the
 * workout, and the page says so.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, Btn, Empty, Icon, OptionCard, RouterLink],
  selector: 'qs-scenery-page',
  styleUrl: './scenery.scss',
  templateUrl: './scenery.html',
})
export class SceneryPage {
  private readonly catalog = inject(SCENERY_CATALOG);
  private readonly riders = inject(RIDER_STORE);
  private readonly nextRide = inject(NextRide);

  /** The sceneries; `null` while they are read. */
  protected readonly sceneries = signal<readonly Scenery[] | null>(null);
  /** Whether the sceneries could not be read. */
  protected readonly failed = signal(false);
  /** Whether the rider's choice could not be kept. */
  protected readonly notKept = signal(false);

  /** The scenery of the rider's next ride: their choice, or the first. */
  protected readonly chosen = computed(() =>
    resolveScenery(this.riders.current(), this.sceneries() ?? []),
  );
  /** The route of the next ride, in a sentence: "Pyramid 30 is 30 min and 3 laps". */
  protected readonly route = computed(() => {
    const route = this.nextRide.route();
    if (!route) return '';
    const { minutes, laps } = routeSummary(route);
    return `${route.name} is ${minutes} min and ${laps} ${laps === 1 ? 'lap' : 'laps'} wherever you ride it.`;
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.failed.set(false);
    this.sceneries.set(null);
    try {
      this.sceneries.set(await this.catalog.list());
    } catch {
      this.failed.set(true);
    }
  }

  protected async choose(id: string): Promise<void> {
    this.notKept.set(false);
    try {
      await this.riders.setScenery(id);
    } catch {
      this.notKept.set(true);
    }
  }
}
