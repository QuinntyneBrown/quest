import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A word or two that marks a thing, such as a ride that ended early. Its words carry it. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'tag',
    '[class.tag--pb]': "variant() === 'pb'",
    '[class.tag--early]': "variant() === 'early'",
  },
  selector: 'qs-tag',
  styleUrl: './tag.scss',
  templateUrl: './tag.html',
})
export class Tag {
  readonly variant = input<'default' | 'pb' | 'early'>('default');
}
