import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  model,
  viewChild,
} from '@angular/core';

/**
 * A labelled text input with its help line, or its error in place of the help. The error is
 * text; an action that goes with it is projected into `[slot=error-action]`. A button that
 * acts on what is typed is projected into `[slot=action]` and stands beside the input. The input is
 * marked `aria-invalid` and described by whichever line is shown.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field' },
  selector: 'qs-text-field',
  styleUrl: './text-field.scss',
  templateUrl: './text-field.html',
})
export class TextField {
  readonly label = input.required<string>();
  /** The input's id; the help and the error take their ids from it. */
  readonly inputId = input.required<string>();
  readonly value = model('');
  readonly help = input('');
  readonly error = input<string | null>(null);
  readonly autocomplete = input<AutoFill>('off');
  readonly maxlength = input<number | null>(null);
  readonly readonly = input(false);
  /** What the input holds: plain text, or an address, which brings the address keyboard. */
  readonly type = input<'text' | 'url'>('text');

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  /** Moves keyboard focus to the input, as after a refused entry. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }
}
