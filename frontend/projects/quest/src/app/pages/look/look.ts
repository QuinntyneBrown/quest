import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LOOK_CATALOG, type Look, RIDER_STORE } from '@quest/api';
import { Alert } from '@quest/components/alert';
import { BackLink } from '@quest/components/back-link';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { OptionCard } from '@quest/components/option-card';
import { RiderFigure } from '@quest/components/rider-figure';
import { resolveLook } from '@quest/domain/looks';

/**
 * The look page: the eight looks as cards, each a drawing named in words, one of them chosen.
 * A choice is kept for the rider at once. A look is drawn and nothing else: it changes no rule
 * of the ride, and the page says so.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Alert, BackLink, Btn, Empty, Icon, OptionCard, RiderFigure, RouterLink],
  selector: 'qs-look-page',
  styleUrl: './look.scss',
  templateUrl: './look.html',
})
export class LookPage {
  private readonly catalog = inject(LOOK_CATALOG);
  private readonly riders = inject(RIDER_STORE);
  protected readonly rider = this.riders.current;

  /** The looks; `null` while they are read. */
  protected readonly looks = signal<readonly Look[] | null>(null);
  /** Whether the looks could not be read. */
  protected readonly failed = signal(false);
  /** The look the rider pressed that could not be kept; `null` when the last choice was. */
  protected readonly unsaved = signal<Look | null>(null);

  /** The look shown as chosen: the one just pressed, kept or not, or the rider's own. */
  protected readonly chosen = computed(
    () => this.unsaved() ?? resolveLook(this.rider(), this.looks() ?? []),
  );

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.failed.set(false);
    this.looks.set(null);
    try {
      this.looks.set(await this.catalog.list());
    } catch {
      this.failed.set(true);
    }
  }

  protected async choose(id: string): Promise<void> {
    const look = this.looks()?.find((candidate) => candidate.id === id);
    if (!look) return;
    try {
      await this.riders.setLook(id);
      this.unsaved.set(null);
    } catch {
      this.unsaved.set(look);
    }
  }
}
