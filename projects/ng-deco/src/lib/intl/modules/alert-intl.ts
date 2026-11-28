import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the accessible label for closing an alert.
 *
 * @see {@link DC_ALERT_INTL}
 */
export interface DcAlertIntl {
  /** Accessible name of the close button. */
  close: string;
}

/**
 * Provides a root-scoped writable signal containing alert labels.
 *
 * The initial label is empty; configure it through application-level internationalization providers.
 *
 * @see {@link DcAlertIntl}
 * @see {@link provideDcIntl}
 */
export const DC_ALERT_INTL = new InjectionToken('DC_ALERT_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcAlertIntl>({
      close: '',
    }),
});
