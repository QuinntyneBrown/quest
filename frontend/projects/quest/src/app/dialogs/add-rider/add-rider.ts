import { Fullscreen } from '../../fullscreen/fullscreen';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RIDER_STORE, type Rider } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Dialog } from '@quest/components/dialog';
import { TextField } from '@quest/components/text-field';
import { RIDER_NAME_MAX, type RiderNameRefusal, validateRiderName } from '@quest/domain/engine';

/** The riders already on the device, to refuse a name that one of them has. */
export interface AddRiderData {
  readonly riders: readonly Rider[];
}

/** How the dialog ended: with the rider who is now current. Closed without one, it is undefined. */
export interface AddRiderResult {
  readonly rider: Rider;
}

/** Adds a rider by name and makes them current, or says why the name was refused. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Fullscreen, Btn, Dialog, TextField],
  selector: 'qs-add-rider-dialog',
  styleUrl: './add-rider.scss',
  templateUrl: './add-rider.html',
})
export class AddRiderDialog {
  private readonly ref = inject<DialogRef<AddRiderResult>>(DialogRef);
  private readonly data = inject<AddRiderData>(DIALOG_DATA);
  private readonly store = inject(RIDER_STORE);
  private readonly field = viewChild.required(TextField);

  protected readonly max = RIDER_NAME_MAX;
  protected readonly name = signal('');
  protected readonly busy = signal(false);
  protected readonly refusal = signal<RiderNameRefusal | null>(null);
  /** The rider could not be saved, though the name was fine. */
  protected readonly failed = signal(false);

  protected readonly error = computed(() => {
    const refusal = this.refusal();
    switch (refusal?.code) {
      case 'empty':
        return 'Enter your name.';
      case 'too-long':
        return `Use ${RIDER_NAME_MAX} characters or fewer. This name has ${refusal.length}.`;
      case 'duplicate':
        return `${refusal.existing} is already riding here.`;
      default:
        return this.failed() ? "Quest couldn't save that. Try again." : null;
    }
  });

  /** The rider already on the device whose name was entered, to offer in place of adding. */
  protected readonly existing = computed(() => {
    const name = this.refusal()?.existing;
    return this.data.riders.find((rider) => rider.name === name) ?? null;
  });

  protected async add(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.failed.set(false);
    const names = this.data.riders.map((rider) => rider.name);
    this.refusal.set(validateRiderName(this.name(), names));
    if (this.refusal()) return this.field().focus();
    this.setBusy(true);
    try {
      this.ref.close({ rider: await this.store.add(this.name()) });
    } catch {
      this.setBusy(false);
      this.failed.set(true);
      this.field().focus();
    }
  }

  protected async pick(rider: Rider): Promise<void> {
    this.ref.close({ rider: await this.store.choose(rider.id) });
  }

  protected cancel(): void {
    this.ref.close();
  }

  /** While the rider is saved the dialog stays open: Escape and the dimmed page do nothing. */
  private setBusy(busy: boolean): void {
    this.busy.set(busy);
    this.ref.disableClose = busy;
  }
}
