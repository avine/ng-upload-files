import { dcFileMatchesAccept } from '../file';
import type { DcFileUploadConstraints, DcFileUploadRejectionReason } from './file-upload-types';

/** Whether a file is within the maximum size in bytes (inclusive); `undefined` means no limit. */
export const _fitsMaxFileSize = (file: File, maxFileSize: number | undefined): boolean =>
  maxFileSize === undefined || file.size <= maxFileSize;

/**
 * Returns the first per-file constraint a file violates (`accept`, then `maxFileSize`), or
 * `undefined` when it matches both. The file count (`maxFiles`) is not a per-file constraint.
 */
export const _fileConstraintViolation = (
  file: File,
  constraints: Pick<DcFileUploadConstraints, 'accept' | 'maxFileSize'>,
): Exclude<DcFileUploadRejectionReason, 'maxFiles'> | undefined => {
  if (!dcFileMatchesAccept(file, constraints.accept)) {
    return 'accept';
  }
  if (!_fitsMaxFileSize(file, constraints.maxFileSize)) {
    return 'maxFileSize';
  }
  return undefined;
};

/**
 * Converts a nonempty input value to a finite number, or leaves the numeric constraint unset.
 *
 * `null`, `undefined` and the empty string return `undefined`; other values use `Number()`
 * coercion, with non-finite results also returning `undefined`. Zero, negative values and
 * fractions are preserved; this transform does not enforce a nonnegative integer limit.
 * Values that cannot be coerced by `Number()` can throw.
 *
 * @param value Input binding or attribute value to convert.
 * @returns A finite number, or `undefined` for an empty or non-finite value.
 */
export const _numberOrUndefined = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};
