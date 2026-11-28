const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/**
 * Formats a byte count as a localized size using decimal multiples of 1000.
 *
 * Negative values are clamped to zero. Units range from bytes through gigabytes, with
 * larger sizes remaining in gigabytes. Byte values are rounded to integers; scaled values
 * use at most one fractional digit. Unit labels, separators, and spacing follow
 * `Intl.NumberFormat` for the supplied locale.
 *
 * @param bytes Size in bytes.
 * @param locale Locale identifier accepted by `Intl.NumberFormat`, such as `en` or `fr`.
 * @returns Localized size with a short unit label.
 *
 * @example
 * ```ts
 * import { dcFileFormatSize } from '../file';
 *
 * const label = dcFileFormatSize(1_500_000, 'en');
 * const frenchLabel = dcFileFormatSize(1_500_000, 'fr');
 * ```
 */
export const dcFileFormatSize = (bytes: number, locale: string): string => {
  let value = Math.max(0, bytes);
  let unitIndex = 0;

  while (value >= 1000 && unitIndex < UNITS.length - 1) {
    value /= 1000;
    unitIndex++;
  }

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[unitIndex],
    unitDisplay: 'short',
    maximumFractionDigits: unitIndex === 0 ? 0 : 1,
  }).format(value);
};
