import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines labels and placeholders for date-range and week-range pickers.
 *
 * @see {@link DC_DATE_PICKER_INTL}
 */
export interface DcDatePickerIntl {
  /** Label for selecting a week. */
  weekLabel: string;
  /** Label for selecting a date range. */
  rangeLabel: string;
  /** Placeholder for the range's start date. */
  startDate: string;
  /** Placeholder for the range's end date. */
  endDate: string;
}

/**
 * Provides a root-scoped writable signal containing date-picker labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 * These labels do not configure the date adapter's locale or date formats.
 *
 * @see {@link DcDatePickerIntl}
 * @see {@link provideDcIntl}
 */
export const DC_DATE_PICKER_INTL = new InjectionToken('DC_DATE_PICKER_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcDatePickerIntl>({
      weekLabel: '',
      rangeLabel: '',
      startDate: '',
      endDate: '',
    }),
});
