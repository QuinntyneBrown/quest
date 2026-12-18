import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Stands in for a page until its slice is built: the page's one heading. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-placeholder-page',
  styleUrl: './placeholder.scss',
  templateUrl: './placeholder.html',
})
export class PlaceholderPage {
  /** Bound from the route's data. */
  readonly heading = input.required<string>();
}
