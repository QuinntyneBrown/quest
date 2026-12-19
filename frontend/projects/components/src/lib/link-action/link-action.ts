import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A small link beside a panel's label, such as Change. It sits on the `<a>` itself. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'link-action' },
  selector: 'a[qs-link-action]',
  styleUrl: './link-action.scss',
  templateUrl: './link-action.html',
})
export class LinkAction {}
