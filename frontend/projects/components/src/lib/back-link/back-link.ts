import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Icon } from '../icon/icon';

/** The way back to the page above this one, named for that page. It sits on the `<a>` itself. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'back-link' },
  imports: [Icon],
  selector: 'a[qs-back-link]',
  styleUrl: './back-link.scss',
  templateUrl: './back-link.html',
})
export class BackLink {}
