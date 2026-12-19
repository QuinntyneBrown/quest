import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * One of a few things to choose between, as a card with a picture: a radio button, so the
 * cards of one `group` are one stop for the Tab key and the arrow keys move between them. The
 * chosen card carries a check mark and a heavier edge, not colour alone. The picture is
 * decoration: the title and the text, or `label`, say what the card is.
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
  /** The card's title; a card told by its text alone has none. */
  readonly heading = input('');
  readonly text = input('');
  /** The picture's address. A card with no picture shows what is projected into `[slot=media]`. */
  readonly image = input('');
  /** The radio button's name for a screen reader, when the card's words are not its label. */
  readonly label = input('');
  /** `look` gives the media room for a drawing in place of a photograph. */
  readonly variant = input<'picture' | 'look'>('picture');
  readonly checked = input(false);
  /** Emits the card's value when the rider chooses it. */
  readonly choose = output<string>();
}
