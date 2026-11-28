import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the font-size selector label and size-option labels.
 *
 * @see {@link DC_FONT_SIZE_INTL}
 */
export interface DcFontSizeIntl {
  /** Label for the font-size control group. */
  label: string;
  /** Label for the small font-size option. */
  small: string;
  /** Label for the medium font-size option. */
  medium: string;
  /** Label for the large font-size option. */
  large: string;
}

/**
 * Provides a root-scoped writable signal containing font-size selector labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcFontSizeIntl}
 * @see {@link provideDcIntl}
 */
export const DC_FONT_SIZE_INTL = new InjectionToken('DC_FONT_SIZE_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcFontSizeIntl>({
      label: '',
      small: '',
      medium: '',
      large: '',
    }),
});
