import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the text displayed when a user has no roles.
 *
 * @see {@link DC_IAM_INTL}
 */
export interface DcIamIntl {
  /** Placeholder text for an empty role list. */
  noRole: string;
}

/**
 * Provides a root-scoped writable signal containing identity and access management labels.
 *
 * The initial label is empty; configure it through application-level internationalization providers.
 *
 * @see {@link DcIamIntl}
 * @see {@link provideDcIntl}
 */
export const DC_IAM_INTL = new InjectionToken('DC_IAM_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcIamIntl>({
      noRole: '',
    }),
});
