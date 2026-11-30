import { _fileConstraintViolation, _isSameFile, _uniqueFiles } from './_file-upload-utils';
import type { DcFileUploadConstraints, DcFileUploadRejection } from './file-upload-types';

/** Splits the candidate files between the control value and the rejections. */
export interface _FilePartition {
  /** Candidates matching every constraint, in candidate order, within the file-count limit. */
  readonly value: File[];
  /** Other candidates, in candidate order, each with the first constraint it violates. */
  readonly rejections: DcFileUploadRejection[];
}

/**
 * Splits candidate files between the value and the rejections, as a pure function of the
 * candidates and the current constraints.
 *
 * Candidates are walked in order. A file violating `accept` or `maxFileSize` is rejected with the
 * first violation (see `_fileConstraintViolation`) and takes no slot. Otherwise it enters the value
 * while a slot is free, else it is rejected with `'maxFiles'`. An omitted `maxFiles` means no
 * count limit; `maxFiles` is the effective limit (single mode is resolved by the caller).
 *
 * @param candidates Files chosen by the user, unique, in selection order.
 * @param constraints Current file constraints and effective file-count limit.
 * @returns New value and rejection arrays; the candidates are not mutated.
 */
export const _partitionFiles = (
  candidates: readonly File[],
  constraints: DcFileUploadConstraints,
): _FilePartition => {
  const value: File[] = [];
  const rejections: DcFileUploadRejection[] = [];

  for (const file of candidates) {
    const violation = _fileConstraintViolation(file, constraints);
    if (violation) {
      rejections.push({ file, reason: violation });
    } else if (constraints.maxFiles === undefined || value.length < constraints.maxFiles) {
      value.push(file);
    } else {
      rejections.push({ file, reason: 'maxFiles' });
    }
  }

  return { value, rejections };
};

/**
 * Candidates of a single-mode selection, which replaces the previous candidates.
 *
 * Incoming files identical to the current file (see `_isSameFile`) are replaced by its instance,
 * so selecting it again keeps its upload status. When at least one incoming file matches `accept`
 * and `maxFileSize`, the candidates are the incoming files only: the current file is replaced.
 * Otherwise the incoming files follow the current file, in selection order: the current file
 * keeps its slot while the incoming files are rejected, even if a later constraint change makes
 * them valid.
 *
 * @param current Current value: at most one file in single mode.
 * @param incoming Selected, dropped or pasted files in selection order.
 * @param constraints Current file constraints.
 * @returns New unique candidates.
 */
export const _replaceCandidates = (
  current: readonly File[],
  incoming: readonly File[],
  constraints: Pick<DcFileUploadConstraints, 'accept' | 'maxFileSize'>,
): File[] => {
  const files = _uniqueFiles(
    incoming.map((file) => current.find((other) => _isSameFile(other, file)) ?? file),
  );
  const replaces = files.some((file) => !_fileConstraintViolation(file, constraints));
  return replaces ? files : _uniqueFiles([...current, ...files]);
};
