import { Component, ViewEncapsulation, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { _buildInitials } from './_avatar-utils';

/**
 * Displays a circular avatar using a photo, name initials, or a Material icon.
 *
 * A nonempty photo URL takes precedence over initials; otherwise, a name supplies uppercase
 * initials, or the icon defaults to `person` when no initials are available. Photos use a
 * centered, cover-sized CSS background, and image-load failures do not trigger a fallback.
 * The avatar size scales with the host's font size.
 *
 * Provide an appropriate role and accessible label on the host when the avatar conveys
 * information, or use `aria-hidden="true"` when it is decorative.
 *
 * @example
 * Display initials from a name (`John Doe` becomes `JD`).
 * ```html
 * <dc-avatar name="John Doe" role="img" aria-label="John Doe" />
 * ```
 *
 * @example
 * Use initials when a photo URL is unset or empty, or choose a custom fallback icon.
 * ```html
 * <dc-avatar [photoUrl]="photoUrl" name="John Doe" role="img" aria-label="John Doe" />
 * <dc-avatar icon="face" role="img" aria-label="User" />
 * ```
 */
@Component({
  selector: 'dc-avatar',
  host: {
    class: 'dc-avatar',
    '[style.background-image]': 'bgImage()',
  },
  imports: [MatIconModule],
  templateUrl: './avatar.html',
  styleUrl: './avatar.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DcAvatar {
  /**
   * Image URL displayed as a CSS background instead of initials or an icon.
   *
   * An unset or empty value enables the fallback; a failed image request does not.
   */
  photoUrl = input<string>();

  /**
   * Name converted to uppercase initials, displayed only when the photo URL is unset or empty.
   *
   * Uses the first character of the first two space-separated segments; blank names
   * fall back to the icon.
   */
  name = input(undefined, {
    transform: (name?: string) => (name ? _buildInitials(name) : undefined),
  });

  /**
   * Material icon name displayed when neither a photo nor initials are available; defaults to `person`.
   */
  icon = input('person');

  /**
   * CSS `background-image` value for a nonempty photo URL, or `undefined` otherwise.
   */
  protected bgImage = computed(() => (this.photoUrl() ? `url(${this.photoUrl()})` : undefined));
}
