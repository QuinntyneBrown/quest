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
import { RIDER_STORE, type Rider } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { RiderCard } from '@quest/components/rider-card';
import { RiderCardSkeleton } from '@quest/components/rider-card-skeleton';
import type { AddRiderData, AddRiderResult } from '../../dialogs/add-rider/add-rider';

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
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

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

  /** Opens Add a rider. The rider it adds, or picks in place of adding, is current: go on. */
  protected async addRider(): Promise<void> {
    // The dialog and the CDK it opens in are loaded when they are asked for, not with the page.
    const [{ AddRiderDialog }, { Dialog }] = await Promise.all([
      import('../../dialogs/add-rider/add-rider'),
      import('@angular/cdk/dialog'),
    ]);
    const ref = this.injector.get(Dialog).open<AddRiderResult, AddRiderData>(AddRiderDialog, {
      ariaModal: true,
      ariaLabelledBy: 'add-rider-title',
      ariaDescribedBy: 'add-rider-description',
      autoFocus: '#add-rider-name',
      // The dialog fills the screen and draws the dimmed page itself.
      hasBackdrop: false,
      width: '100vw',
      height: '100dvh',
      maxWidth: '100vw',
      data: { riders: this.found()?.riders ?? [] },
    });
    ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result) void this.router.navigateByUrl('/');
    });
  }
}
