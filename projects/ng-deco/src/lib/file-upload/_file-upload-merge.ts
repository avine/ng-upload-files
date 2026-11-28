import { _fileConstraintViolation } from './_file-upload-utils';
import type { DcFileUploadConstraints, DcFileUploadRejection } from './file-upload-types';

/** Compares file names, sizes and last-modified timestamps, without comparing MIME types or contents. */
const _isSameFile = (a: File, b: File): boolean =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** Contains the merged value and the constraint failures from the incoming selection. */
interface _MergeFilesResult {
  /** A new array containing the retained file instances. */
  readonly files: File[];
  /** Incoming files refused by type, size or count limits; silently ignored duplicates are omitted. */
  readonly rejections: DcFileUploadRejection[];
}

/**
 * Applies selection constraints and merges incoming files into a new control-value array.
 *
 * Incoming files are checked against `accept`, then `maxFileSize`; only the first failure
 * is reported for each file. Among files that pass both checks, equal names, sizes and
 * last-modified timestamps identify duplicates, which are silently ignored.
 *
 * Multiple mode is enabled by default: current files are retained without revalidation,
 * their duplicates are ignored, and incoming files are appended in order until `maxFiles`
 * is reached. An omitted count limit allows unlimited additions; an already oversized
 * current value is not truncated.
 *
 * Single mode ignores the supplied `maxFiles`: the first accepted incoming file replaces
 * the entire value, additional distinct accepted files are rejected with `maxFiles`, and
 * the current value is copied unchanged when no incoming file passes type and size checks.
 *
 * @param current Existing files, which are neither mutated nor revalidated.
 * @param incoming Selected, dropped or pasted files in selection order.
 * @param constraints File constraints and an optional single/multiple selection flag.
 * @returns A new value array and the incoming files rejected by the constraints.
 *
 * @see {@link DcFileUploadConstraints}
 * @see {@link DcFileUploadRejection}
 */
export const _mergeFiles = (
  current: readonly File[],
  incoming: readonly File[],
  constraints: DcFileUploadConstraints & { readonly multiple?: boolean },
): _MergeFilesResult => {
  const multiple = constraints.multiple ?? true;
  const maxFiles = multiple ? constraints.maxFiles : 1;
  const rejections: DcFileUploadRejection[] = [];
  const accepted: File[] = [];

  for (const file of incoming) {
    const violation = _fileConstraintViolation(file, constraints);
    if (violation) {
      rejections.push({ file, reason: violation });
    } else if (!accepted.some((other) => _isSameFile(other, file))) {
      accepted.push(file);
    }
  }

  if (!multiple) {
    const [first, ...others] = accepted;
    others.forEach((file) => rejections.push({ file, reason: 'maxFiles' }));
    if (!first) {
      return { files: [...current], rejections };
    }
    // Selecting the current file again keeps its instance, so its upload status is preserved.
    const existing = current.find((other) => _isSameFile(other, first));
    return { files: [existing ?? first], rejections };
  }

  const files = [...current];
  for (const file of accepted) {
    if (files.some((other) => _isSameFile(other, file))) {
      continue;
    }
    if (maxFiles !== undefined && files.length >= maxFiles) {
      rejections.push({ file, reason: 'maxFiles' });
    } else {
      files.push(file);
    }
  }

  return { files, rejections };
};
