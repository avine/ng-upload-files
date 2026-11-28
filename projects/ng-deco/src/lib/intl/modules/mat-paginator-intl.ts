import { InjectionToken, signal } from '@angular/core';
import type { MatPaginatorIntl } from '@angular/material/paginator';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Selects the page-navigation and page-size labels used by the Material paginator adapter.
 *
 * Does not include the range-label formatter or the Material change-notification subject.
 *
 * @see {@link MatPaginatorIntl}
 * @see {@link DC_MAT_PAGINATOR_INTL}
 */
export type DcMatPaginatorIntl = Pick<
  MatPaginatorIntl,
  'firstPageLabel' | 'lastPageLabel' | 'previousPageLabel' | 'nextPageLabel' | 'itemsPerPageLabel'
>;

/**
 * Provides a root-scoped writable signal containing Material paginator labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 * Material components require the separate Material internationalization adapter providers to consume this signal.
 *
 * @see {@link DcMatPaginatorIntl}
 * @see {@link provideDcIntl}
 */
export const DC_MAT_PAGINATOR_INTL = new InjectionToken('DC_MAT_PAGINATOR_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcMatPaginatorIntl>({
      firstPageLabel: '',
      lastPageLabel: '',
      previousPageLabel: '',
      nextPageLabel: '',
      itemsPerPageLabel: '',
    }),
});
