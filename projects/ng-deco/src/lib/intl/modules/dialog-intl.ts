import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines fallback labels for dialog actions without explicit text.
 *
 * @see {@link DC_DIALOG_INTL}
 */
export interface DcDialogIntl {
  /** Fallback label for the cancel action. */
  cancel: string;
  /** Fallback label for the confirm action. */
  confirm: string;
}

/**
 * Provides a root-scoped writable signal containing dialog action labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcDialogIntl}
 * @see {@link provideDcIntl}
 */
export const DC_DIALOG_INTL = new InjectionToken('DC_DIALOG_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcDialogIntl>({
      cancel: '',
      confirm: '',
    }),
});
