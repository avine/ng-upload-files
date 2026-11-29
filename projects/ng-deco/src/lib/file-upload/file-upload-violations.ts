import { dcFileMatchesAccept } from '../file';
import { _fitsMaxFileSize } from './_file-upload-utils';
import type { DcFileUploadConstraints, DcFileUploadViolations } from './file-upload-types';
import type { dcFileUploadValidator, dcValidateFileUpload } from './file-upload-validators'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Reports all file-type, size and count violations in a file list without changing it.
 *
 * `null` and `undefined` are treated as an empty list. Only failed constraints appear in the
 * result: `accept` and `maxFileSize` contain the offending file instances, while `maxFiles`
 * contains the configured maximum and the actual list length. A file can appear in both
 * file arrays, and duplicate entries are counted and reported without deduplication.
 *
 * This framework-independent check is the base of the form validators and can be used
 * directly, e.g. to show which files fail which constraint. It does not enforce requiredness or single-selection mode;
 * omitted constraints impose no restriction, and numeric limits are compared as supplied.
 *
 * @param files File list to inspect, or `null`/`undefined` for an empty list.
 * @param constraints Allowed file types and maximum size and count.
 * @returns Failed constraints, or `null` when every configured constraint is satisfied.
 *
 * @example
 * ```ts
 * import { dcFileUploadViolations } from '@jcdfr/ng-deco/file-upload';
 *
 * const file = new File(['content'], 'notes.txt', { type: 'text/plain' });
 * const errors = dcFileUploadViolations([file], { accept: '.pdf', maxFiles: 1 });
 * // { accept: [file] }
 * ```
 *
 * @see {@link DcFileUploadViolations}
 * @see {@link DcFileUploadConstraints}
 * @see {@link dcFileMatchesAccept}
 * @see {@link dcValidateFileUpload}
 * @see {@link dcFileUploadValidator}
 */
export const dcFileUploadViolations = (
  files: readonly File[] | null | undefined,
  constraints: DcFileUploadConstraints,
): DcFileUploadViolations | null => {
  const list = files ?? [];
  const accept = list.filter((file) => !dcFileMatchesAccept(file, constraints.accept));
  const maxFileSize = list.filter((file) => !_fitsMaxFileSize(file, constraints.maxFileSize));
  const tooMany = constraints.maxFiles !== undefined && list.length > constraints.maxFiles;

  if (!accept.length && !maxFileSize.length && !tooMany) {
    return null;
  }

  return {
    ...(accept.length ? { accept } : {}),
    ...(maxFileSize.length ? { maxFileSize } : {}),
    ...(tooMany ? { maxFiles: { max: constraints.maxFiles!, actual: list.length } } : {}),
  };
};
