import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the theme selector label and color-scheme option labels.
 *
 * @see {@link DC_THEME_INTL}
 */
export interface DcThemeIntl {
  /** Label for the theme control group. */
  label: string;
  /** Label for the light color scheme. */
  light: string;
  /** Label for the dark color scheme. */
  dark: string;
  /** Label for following the system color-scheme preference. */
  system: string;
}

/**
 * Provides a root-scoped writable signal containing theme-selector labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcThemeIntl}
 * @see {@link provideDcIntl}
 */
export const DC_THEME_INTL = new InjectionToken('DC_THEME_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcThemeIntl>({
      label: '',
      light: '',
      dark: '',
      system: '',
    }),
});
