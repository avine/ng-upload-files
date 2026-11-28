import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines names for layout regions and mobile navigation controls.
 *
 * @see {@link DC_LAYOUT_INTL}
 */
export interface DcLayoutIntl {
  /** Accessible name of the side navigation. */
  sidenav: string;
  /** Accessible name of the sidebar. */
  sidebar: string;
  /** Label for closing the sidebar. */
  closeSidebar: string;
  /** Accessible name of the mobile menu. */
  mobileMenu: string;
  /** Label for toggling the mobile menu. */
  toggleMobileMenu: string;
  /** Accessible name of the mobile view selector. */
  mobileViewSelector: string;
  /** Label of the main-content option in the mobile view selector. */
  mobileViewContentLabel: string;
}

/**
 * Provides a root-scoped writable signal containing layout labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcLayoutIntl}
 * @see {@link provideDcIntl}
 */
export const DC_LAYOUT_INTL = new InjectionToken('DC_LAYOUT_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcLayoutIntl>({
      sidenav: '',
      sidebar: '',
      closeSidebar: '',
      mobileMenu: '',
      toggleMobileMenu: '',
      mobileViewSelector: '',
      mobileViewContentLabel: '',
    }),
});
