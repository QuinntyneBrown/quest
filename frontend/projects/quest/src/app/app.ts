import { ChangeDetectionStrategy, Component, type ElementRef, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppHeader, NavLink, Wordmark } from '@quest/components';

/** The shell every page stands in: the skip link, the header and the page's outlet. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppHeader, NavLink, RouterLink, RouterLinkActive, RouterOutlet, Wordmark],
  selector: 'qs-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  /** Moves focus to the content. A bare `#main` link would leave the page, given `<base href>`. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
