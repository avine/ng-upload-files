import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the label for the font-family selector.
 *
 * @see {@link DC_FONT_FAMILY_INTL}
 */
export interface DcFontFamilyIntl {
  /** Visible label of the font-family selector. */
  label: string;
}

/**
 * Provides a root-scoped writable signal containing font-family selector labels.
 *
 * The initial label is empty; configure it through application-level internationalization providers.
 * Individual font-family option labels are configured separately.
 *
 * @see {@link DcFontFamilyIntl}
 * @see {@link provideDcIntl}
 */
export const DC_FONT_FAMILY_INTL = new InjectionToken('DC_FONT_FAMILY_INTL', {
  providedIn: 'root',
  factory: () => signal<DcFontFamilyIntl>({ label: '' }),
});
