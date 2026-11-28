import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the label for skipping navigation to reach the main content.
 *
 * @see {@link DC_FOCUS_CONTENT_INTL}
 */
export interface DcFocusContentIntl {
  /** Text of the skip-to-content link and accessible name of its navigation region. */
  skipLinks: string;
}

/**
 * Provides a root-scoped writable signal containing focus-content labels.
 *
 * The initial label is empty; configure it through application-level internationalization providers.
 *
 * @see {@link DcFocusContentIntl}
 * @see {@link provideDcIntl}
 */
export const DC_FOCUS_CONTENT_INTL = new InjectionToken('DC_FOCUS_CONTENT_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcFocusContentIntl>({
      skipLinks: '',
    }),
});
