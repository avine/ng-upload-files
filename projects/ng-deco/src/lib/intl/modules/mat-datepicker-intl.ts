import { InjectionToken, signal } from '@angular/core';
import type { MatDatepickerIntl } from '@angular/material/datepicker';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Selects the calendar and navigation labels used by the Material datepicker adapter.
 *
 * Contains only the listed text properties, not the Material change-notification subject.
 * These labels do not configure the date adapter's locale or date formats.
 *
 * @see {@link MatDatepickerIntl}
 * @see {@link DC_MAT_DATEPICKER_INTL}
 */
export type DcMatDatepickerIntl = Pick<
  MatDatepickerIntl,
  | 'calendarLabel'
  | 'closeCalendarLabel'
  | 'comparisonDateLabel'
  | 'nextMonthLabel'
  | 'nextMultiYearLabel'
  | 'nextYearLabel'
  | 'openCalendarLabel'
  | 'prevMonthLabel'
  | 'prevMultiYearLabel'
  | 'prevYearLabel'
  | 'switchToMonthViewLabel'
  | 'switchToMultiYearViewLabel'
>;

/**
 * Provides a root-scoped writable signal containing Material datepicker labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 * Material components require the separate Material internationalization adapter providers to consume this signal.
 *
 * @see {@link DcMatDatepickerIntl}
 * @see {@link provideDcIntl}
 */
export const DC_MAT_DATEPICKER_INTL = new InjectionToken('DC_MAT_DATEPICKER_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcMatDatepickerIntl>({
      calendarLabel: '',
      closeCalendarLabel: '',
      comparisonDateLabel: '',
      nextMonthLabel: '',
      nextMultiYearLabel: '',
      nextYearLabel: '',
      openCalendarLabel: '',
      prevMonthLabel: '',
      prevMultiYearLabel: '',
      prevYearLabel: '',
      switchToMonthViewLabel: '',
      switchToMultiYearViewLabel: '',
    }),
});
