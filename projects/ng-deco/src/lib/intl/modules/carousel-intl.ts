import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines carousel role descriptions and navigation labels.
 *
 * @see {@link DC_CAROUSEL_INTL}
 */
export interface DcCarouselIntl {
  /** Accessible role description for the carousel. */
  carousel: string;
  /** Accessible role description for an individual slide. */
  slide: string;
  /** Label for navigating to the previous slide. */
  prev: string;
  /** Label for navigating to the next slide. */
  next: string;
  /** Prefix of each navigation dot's accessible name, followed by its snap index and total. */
  scrollSnap: string;
}

/**
 * Provides a root-scoped writable signal containing carousel labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcCarouselIntl}
 * @see {@link provideDcIntl}
 */
export const DC_CAROUSEL_INTL = new InjectionToken('DC_CAROUSEL_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcCarouselIntl>({
      carousel: '',
      slide: '',
      prev: '',
      next: '',
      scrollSnap: '',
    }),
});
