import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The header of every page. The app fills its slots: `[slot=wordmark]`, the links of the
 * primary navigation in `[slot=nav]`, the rider switch in `[slot=rider]`
 * and the fullscreen control in `[slot=display]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-app-header',
  styleUrl: './app-header.scss',
  templateUrl: './app-header.html',
})
export class AppHeader {}
