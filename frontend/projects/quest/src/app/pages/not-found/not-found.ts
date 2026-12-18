import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';

/** The page for an address that is not on this device, with the way back to the routes. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Empty, RouterLink],
  selector: 'qs-not-found-page',
  styleUrl: './not-found.scss',
  templateUrl: './not-found.html',
})
export class NotFoundPage {}
