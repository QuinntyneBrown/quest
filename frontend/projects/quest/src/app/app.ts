import { Fullscreen } from './fullscreen/fullscreen';
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { BLUETOOTH_SUPPORT, RIDER_STORE } from '@quest/api';
import { AppHeader } from '@quest/components/app-header';
import { Banner } from '@quest/components/banner';
import { NavLink } from '@quest/components/nav-link';
import { RiderSwitch } from '@quest/components/rider-switch';
import { Wordmark } from '@quest/components/wordmark';

/** The shell every page stands in: the skip link, the header and the page's outlet. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Fullscreen,
    AppHeader,
    Banner,
    NavLink,
    RiderSwitch,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Wordmark,
  ],
  selector: 'qs-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly riders = inject(RIDER_STORE);

  /** This browser cannot reach a bike: say so on every page, and offer no Connect. */
  protected readonly unsupported = !inject(BLUETOOTH_SUPPORT).available();

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: '' },
  );

  /**
   * Who is riding, for the header. The riders page shows the wordmark and display control, as it does while
   * nobody is riding: the navigation and the rider switch belong to a chosen rider.
   */
  protected readonly rider = computed(() =>
    this.url().split(/[?#]/)[0] === '/riders' ? null : this.riders.current(),
  );

  constructor() {
    // Pages without the rider guard, such as not-found, still show who is riding. A device
    // that cannot be read shows nobody; the riders page says what is wrong.
    this.riders.restore().catch(() => null);
  }

  /**
   * The ride screen fills the display: no header, no banner and no page margins, so the rider
   * cannot switch rider or wander off mid-ride by a stray touch.
   */
  protected readonly immersive = computed(() =>
    /\/ride\/riding$/.test(this.url().split(/[?#]/)[0]),
  );

  /** Moves focus to the content. A bare `#main` link would leave the page, given `<base href>`. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
