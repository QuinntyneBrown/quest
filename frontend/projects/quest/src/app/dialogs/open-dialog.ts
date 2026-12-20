import type { DialogRef } from '@angular/cdk/dialog';
import type { Injector, Type } from '@angular/core';

/** What a dialog needs to be opened: how it is named, where focus starts, and its data. */
export interface OpenDialog<D> {
  /** The id of the dialog's heading. */
  readonly labelledBy: string;
  /** The id of the sentence under the heading. */
  readonly describedBy: string;
  /** A selector for the element that takes focus when the dialog opens. */
  readonly autoFocus: string;
  readonly data?: D;
  readonly closeOnNavigation?: boolean;
}

/**
 * Opens a dialog in a CDK Dialog, which traps focus, closes on Escape and returns focus to the
 * control that opened it. The dialog and the CDK are imported here, when the dialog is asked
 * for, so neither is loaded with the page. The dialog's dependencies come from `injector`, so
 * it sees what the page's route provides.
 */
export async function openDialog<R, D = unknown>(
  injector: Injector,
  load: () => Promise<Type<unknown>>,
  options: OpenDialog<D>,
): Promise<DialogRef<R>> {
  const [component, { Dialog }] = await Promise.all([load(), import('@angular/cdk/dialog')]);
  return injector.get(Dialog).open<R, D>(component, {
    injector,
    ariaModal: true,
    closeOnNavigation: options.closeOnNavigation ?? true,
    ariaLabelledBy: options.labelledBy,
    ariaDescribedBy: options.describedBy,
    autoFocus: options.autoFocus,
    // The dialog fills the screen and draws the dimmed page itself.
    hasBackdrop: false,
    width: '100vw',
    height: '100dvh',
    maxWidth: '100vw',
    data: options.data,
  });
}
