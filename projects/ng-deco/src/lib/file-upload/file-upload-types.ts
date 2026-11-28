import type { DcFileUpload } from './file-upload'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Describes the app-managed upload state displayed for a single file.
 *
 * Supply statuses through the component's `fileStatusMap` input; the component does not upload files.
 * A defined `progress` shows determinate progress, otherwise `uploading: true` shows an
 * indeterminate bar. A truthy `error` or `done` hides progress; an error takes precedence over
 * the success message when both are set. Reaching 100 percent does not implicitly set `done`.
 *
 * Statuses are display only: they never change which files are selected or removable. Make the
 * field `readonly` while uploading so files can't be removed or added.
 *
 * `done` is meant to be transitional: once uploaded, the app moves the file out of the field
 * into its own list of uploaded files.
 *
 * @example
 * ```ts
 * import type { DcFileUploadStatus } from '@jcdfr/ng-deco/file-upload';
 *
 * const status: DcFileUploadStatus = { progress: 40 };
 * const completed: DcFileUploadStatus = { done: true };
 * ```
 *
 * @see {@link DcFileUpload}
 */
export interface DcFileUploadStatus {
  /** Upload percentage from 0 to 100; a defined value takes precedence over `uploading`. */
  readonly progress?: number;
  /** Shows indeterminate progress when true, with no defined percentage, nonempty error or `done: true`. */
  readonly uploading?: boolean;
  /** App-translated error message; a nonempty message hides progress and overrides success text. */
  readonly error?: string;
  /** Marks a successful upload and hides progress (unless `error` is also set). */
  readonly done?: boolean;
}

/**
 * Associates the file instances in a control value with their app-managed upload statuses.
 *
 * Keys are matched by object identity, not by filename: use the same `File` instances as in
 * the control value. Publish a new map when statuses change so a signal or component input
 * can observe the update; a file without an entry has no upload status.
 *
 * @example
 * ```ts
 * import { signal } from '@angular/core';
 * import type { DcFileUploadStatusMap } from '@jcdfr/ng-deco/file-upload';
 *
 * const file = new File(['content'], 'notes.txt');
 * const status = signal<DcFileUploadStatusMap>(new Map());
 * status.update((map) => new Map(map).set(file, { uploading: true }));
 * status.update((map) => new Map(map).set(file, { done: true }));
 * ```
 *
 * @see {@link DcFileUploadStatus}
 */
export type DcFileUploadStatusMap = ReadonlyMap<File, DcFileUploadStatus>;

/**
 * Identifies the constraint keeping a chosen file out of the value.
 *
 * `accept` means the file type does not match, `maxFileSize` means its size exceeds the
 * byte limit, and `maxFiles` means no slot is left, including extra files in single mode.
 * Type and size checks precede the count check, and only one reason is reported per rejected
 * file; ignored duplicates have no rejection.
 */
export type DcFileUploadRejectionReason = 'accept' | 'maxFileSize' | 'maxFiles';

/**
 * Pairs a chosen file kept out of the value with the constraint it violates.
 *
 * Rejections are listed separately from the value, with their reason evaluated against the
 * current constraints: a rejected file enters the value as soon as it fits. The rejections of a
 * user selection are also emitted through the file picker's `rejected` output.
 */
export interface DcFileUploadRejection {
  /** Original chosen file instance. */
  readonly file: File;
  /**
   * Constraint that prevented this file from being accepted.
   *
   * @see {@link DcFileUploadRejectionReason}
   */
  readonly reason: DcFileUploadRejectionReason;
}

/**
 * Configures file-type, individual-size and total-count limits for selection and validation.
 *
 * All constraints are optional: an omitted constraint imposes no restriction. Size limits
 * are inclusive and count limits are compared as supplied. The rendered file picker keeps its
 * value within its limits, while validation helpers inspect the entire supplied value without
 * changing it.
 *
 * @example
 * ```ts
 * import type { DcFileUploadConstraints } from '@jcdfr/ng-deco/file-upload';
 *
 * const constraints: DcFileUploadConstraints = {
 *   accept: 'image/*,.pdf',
 *   maxFileSize: 5_000_000,
 *   maxFiles: 3,
 * };
 * ```
 */
export interface DcFileUploadConstraints {
  /**
   * Comma-separated filename extensions or MIME types, such as `'image/*,.pdf'`.
   * Matching is case-insensitive and ignores whitespace and empty tokens; an omitted value
   * or a list with no nonempty tokens accepts all files. MIME checks use `file.type` without
   * inspecting file contents or inferring a type from the extension.
   */
  readonly accept?: string;
  /** Maximum size of each file in bytes; a file exactly at the limit is accepted. */
  readonly maxFileSize?: number;
  /**
   * Maximum total number of files; zero permits an empty value only.
   * Use nonnegative integers: the picker fills slots while the count is below the limit, so a
   * fractional limit can admit a final count that validation rejects. The picker exposes its
   * count limit as `maxLength` and limits single mode to one file.
   *
   * @see {@link DcFileUpload.maxLength}
   */
  readonly maxFiles?: number;
}
