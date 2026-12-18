import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS, type IconName } from './icon-paths';

/** A decorative line icon. It is hidden from assistive technology: the text beside it names it. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-icon',
  styleUrl: './icon.scss',
  templateUrl: './icon.html',
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected readonly path = computed(() => ICON_PATHS[this.name()]);
}
