import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the accessible label for the loading indicator.
 *
 * @see {@link DC_LOADING_INTL}
 */
export interface DcLoadingIntl {
  /** Accessible name of the spinner, also displayed as text when motion is reduced. */
  label: string;
}

/**
 * Provides a root-scoped writable signal containing loading labels.
 *
 * The initial label is empty; configure it through application-level internationalization providers.
 *
 * @see {@link DcLoadingIntl}
 * @see {@link provideDcIntl}
 */
export const DC_LOADING_INTL = new InjectionToken('DC_LOADING_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcLoadingIntl>({
      label: '',
    }),
});
