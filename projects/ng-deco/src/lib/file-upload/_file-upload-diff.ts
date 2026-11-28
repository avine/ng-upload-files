import type { _FilePartition } from './_file-upload-partition';
import type { DcFileUploadRejection } from './file-upload-types';

/** Difference between two partitions, as announced to assistive technology. */
export interface _PartitionDiff {
  /** Files listed before (value or rejections) and no longer listed: removed or dismissed. */
  readonly removed: File[];
  /** Files moved from the value to the rejections, e.g. by a constraint change. */
  readonly excluded: DcFileUploadRejection[];
  /** Files entering the value, including former rejections that now fit. */
  readonly added: File[];
  /** Rejections of files outside the previous value: new, or with a different reason. */
  readonly rejected: DcFileUploadRejection[];
}

/**
 * Computes what changed between two partitions, in display order of the announcement:
 * removed, excluded, added, then rejected files. Files are compared by instance.
 *
 * @param previous Partition announced last.
 * @param next New partition.
 * @returns The changes; every array is empty when nothing visible changed.
 */
export const _diffPartitions = (previous: _FilePartition, next: _FilePartition): _PartitionDiff => {
  const previousReason = new Map(previous.rejections.map(({ file, reason }) => [file, reason]));
  const nextFiles = new Set([...next.value, ...next.rejections.map(({ file }) => file)]);

  return {
    removed: [...previous.value, ...previous.rejections.map(({ file }) => file)].filter(
      (file) => !nextFiles.has(file),
    ),
    excluded: next.rejections.filter(({ file }) => previous.value.includes(file)),
    added: next.value.filter((file) => !previous.value.includes(file)),
    rejected: next.rejections.filter(
      ({ file, reason }) => !previous.value.includes(file) && previousReason.get(file) !== reason,
    ),
  };
};

/** Whether a diff holds no change. */
export const _isEmptyDiff = ({ removed, excluded, added, rejected }: _PartitionDiff): boolean =>
  !removed.length && !excluded.length && !added.length && !rejected.length;
