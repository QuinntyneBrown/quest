import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { LOOK_CATALOG, type Look, RIDER_STORE, type Rider } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { RiderCard } from '@quest/components/rider-card';
import { RiderCardSkeleton } from '@quest/components/rider-card-skeleton';
import { HttpLookCatalog, resolveLook } from '@quest/domain/looks';
import type { AddRiderData, AddRiderResult } from '../../dialogs/add-rider/add-rider';
import { openDialog } from '../../dialogs/open-dialog';

/** Who's riding: the riders on the device, to choose from, and the way to add one. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Empty, Icon, RiderCard, RiderCardSkeleton],
  // This page stands outside the rider's pages, so it brings the looks for its portraits.
  providers: [{ provide: LOOK_CATALOG, useFactory: () => new HttpLookCatalog() }],
  selector: 'qs-riders-page',
  styleUrl: './riders.scss',
  templateUrl: './riders.html',
})
export class RidersPage {
  private readonly store = inject(RIDER_STORE);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** The riders and the one chosen last; `null` while the device is read. */
  protected readonly found = signal<{ riders: Rider[]; currentId: string | null } | null>(null);
  /** The looks, for the riders' portraits; empty until read, or if they cannot be. */
  private readonly looks = signal<readonly Look[]>([]);
  /** Whether the device's storage could not be read. */
  protected readonly failed = signal(false);

  constructor() {
    // A portrait without its look's colours is still a portrait: the riders never wait on it.
    void inject(LOOK_CATALOG)
      .list()
      .then((looks) => this.looks.set(looks))
      .catch(() => this.looks.set([]));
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

  /** The look a rider's portrait is drawn with; `null` until the looks are read. */
  protected lookOf(rider: Rider): Look | null {
    return resolveLook(rider, this.looks());
  }

  protected async choose(rider: Rider): Promise<void> {
    await this.store.choose(rider.id);
    await this.router.navigateByUrl('/');
  }

  /** Opens Add a rider. The rider it adds, or picks in place of adding, is current: go on. */
  protected async addRider(): Promise<void> {
    const ref = await openDialog<AddRiderResult, AddRiderData>(
      this.injector,
      () => import('../../dialogs/add-rider/add-rider').then((m) => m.AddRiderDialog),
      {
        labelledBy: 'add-rider-title',
        describedBy: 'add-rider-description',
        autoFocus: '#add-rider-name',
        data: { riders: this.found()?.riders ?? [] },
      },
    );
    ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result) void this.router.navigateByUrl('/');
    });
  }
}
