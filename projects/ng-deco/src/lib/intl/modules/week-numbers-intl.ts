import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the week-number ruler's caption, toolbar name and accessible-label formatter.
 *
 * @see {@link DC_WEEK_NUMBERS_INTL}
 */
export interface DcWeekNumbersIntl {
  /** Accessible name of the week-number toolbar, read by screen readers. */
  weekNumbers: string;
  /** Visible caption in front of the week numbers (keep it short, e.g. "Wk"). */
  week: string;
  /**
   * Formats a week button's accessible name, such as "Week 46, 9 – 15".
   *
   * Receives the raw numeric `week`; simple interpolation uses Latin digits. To localize those
   * digits, format the number explicitly with `Intl.NumberFormat` or `toLocaleString`.
   * `dayRange` is already formatted like the adapter's day cells, including digits and suffixes.
   * It contains only days of the displayed month, but is not trimmed to enabled days: "9 – 15",
   * or "1" for a single day. This same range is the Material tooltip text.
   */
  formatWeekLabel: (week: number, dayRange: string) => string;
}

/**
 * Provides a root-scoped writable signal containing week-number ruler labels and their formatter.
 *
 * Initially the caption and toolbar name are empty, and the formatter returns an empty string.
 * Configure them through application-level internationalization providers before using the ruler.
 *
 * @see {@link DcWeekNumbersIntl}
 * @see {@link provideDcIntl}
 */
export const DC_WEEK_NUMBERS_INTL = new InjectionToken('DC_WEEK_NUMBERS_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcWeekNumbersIntl>({
      weekNumbers: '',
      week: '',
      formatWeekLabel: () => '',
    }),
});
