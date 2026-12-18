import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RIDER_STORE, type Rider } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { RiderCard } from '@quest/components/rider-card';
import { RiderCardSkeleton } from '@quest/components/rider-card-skeleton';

/** Who's riding: the riders on the device, to choose from, and the way to add one. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Empty, Icon, RiderCard, RiderCardSkeleton],
  selector: 'qs-riders-page',
  styleUrl: './riders.scss',
  templateUrl: './riders.html',
})
export class RidersPage {
  private readonly store = inject(RIDER_STORE);
  private readonly router = inject(Router);

  /** The riders and the one chosen last; `null` while the device is read. */
  protected readonly found = signal<{ riders: Rider[]; currentId: string | null } | null>(null);
  /** Whether the device's storage could not be read. */
  protected readonly failed = signal(false);

  constructor() {
    void this.load();
  }

  /** Reads the riders from the device. Plain signals: `resource()` would add 8 kB to `main`. */
  protected async load(): Promise<void> {
    this.failed.set(false);
    this.found.set(null);
    try {
      const current = await this.store.restore();
      this.found.set({ riders: await this.store.list(), currentId: current?.id ?? null });
    } catch {
      this.failed.set(true);
    }
  }

  protected async choose(rider: Rider): Promise<void> {
    await this.store.choose(rider.id);
    await this.router.navigateByUrl('/');
  }
}
