import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A labelled region of a page. The label is its heading and names the region for assistive
 * technology; a link or a legend that goes beside it is projected into `[slot=action]`. The dark tone is dark in both themes.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'panel',
    role: 'region',
    '[class.panel--dark]': "tone() === 'dark'",
    '[attr.aria-labelledby]': 'labelId()',
  },
  selector: 'qs-panel',
  styleUrl: './panel.scss',
  templateUrl: './panel.html',
})
export class Panel {
  readonly label = input.required<string>();
  readonly labelId = input.required<string>();
  readonly tone = input<'default' | 'dark'>('default');
}
