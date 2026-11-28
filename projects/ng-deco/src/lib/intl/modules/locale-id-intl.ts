import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the label for the language selector.
 *
 * @see {@link DC_LOCALE_ID_INTL}
 */
export interface DcLocaleIdIntl {
  /** Visible label of the language selector. */
  label: string;
}

/**
 * Provides a root-scoped writable signal containing language-selector labels.
 *
 * The initial label is empty; configure it through application-level internationalization providers.
 * Individual language option labels are configured separately.
 *
 * @see {@link DcLocaleIdIntl}
 * @see {@link provideDcIntl}
 */
export const DC_LOCALE_ID_INTL = new InjectionToken('DC_LOCALE_ID_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcLocaleIdIntl>({
      label: '',
    }),
});
