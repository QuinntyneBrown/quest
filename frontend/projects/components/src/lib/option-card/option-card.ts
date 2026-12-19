import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * One of a few things to choose between, as a card with a picture: a radio button, so the
 * cards of one `group` are one stop for the Tab key and the arrow keys move between them. The
 * chosen card carries a check mark and a heavier edge, not colour alone. The picture is
 * decoration: the title and the text say what the card is.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  selector: 'qs-option-card',
  styleUrl: './option-card.scss',
  templateUrl: './option-card.html',
})
export class OptionCard {
  /** The name the cards of one choice share. */
  readonly group = input.required<string>();
  readonly value = input.required<string>();
  readonly heading = input.required<string>();
  readonly text = input('');
  /** The picture's address. */
  readonly image = input.required<string>();
  readonly checked = input(false);
  /** Emits the card's value when the rider chooses it. */
  readonly choose = output<string>();
}
