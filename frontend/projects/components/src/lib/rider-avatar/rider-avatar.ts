import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * A rider's picture: head, helmet and kit, or an icon in its place. It is decorative; the name
 * beside it says who it is. Its colours are the default look's until a look is chosen.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'rider-avatar',
    '[class.rider-avatar--sm]': "size() === 'sm'",
    '[class.rider-avatar--lg]': "size() === 'lg'",
    '[style.--rider-avatar-helmet]': 'helmet() || null',
    '[style.--rider-avatar-kit]': 'kit() || null',
  },
  imports: [Icon],
  selector: 'qs-rider-avatar',
  styleUrl: './rider-avatar.scss',
  templateUrl: './rider-avatar.html',
})
export class RiderAvatar {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** An icon to show instead of a rider, as on Add a rider. */
  readonly icon = input<IconName | null>(null);
  /** The helmet's colour, from the rider's look; the accent when it is not given. */
  readonly helmet = input('');
  /** The kit's colour, from the rider's look. */
  readonly kit = input('');
}
