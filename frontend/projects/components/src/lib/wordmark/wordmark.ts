import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Quest's wordmark. It is decorative: the link that holds it carries the name. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wordmark' },
  selector: 'qs-wordmark',
  styleUrl: './wordmark.scss',
  templateUrl: './wordmark.html',
})
export class Wordmark {}
