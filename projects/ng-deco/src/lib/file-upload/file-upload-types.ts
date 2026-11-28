import type { DcFileUpload } from './file-upload'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Describes the app-managed upload state displayed for a single file.
 *
 * Supply statuses through the component's `fileStatus` map; the component does not upload files.
 * A defined `progress` shows determinate progress, otherwise `uploading: true` shows an
 * indeterminate bar. A truthy `error` or `done` hides progress; an error takes precedence over
 * the success message when both are set. Reaching 100 percent does not implicitly set `done`.
 *
 * In the file picker, a file being uploaded (`uploading: true` or a defined `progress`) or
 * uploaded (`done: true`) cannot be removed; a file with an `error` can.
 *
 * `done` is meant to be transitional: once uploaded, the app moves the file out of the field
 * into its own list of uploaded files.
 *
 * @example
 * ```ts
 * import type { DcFileUploadStatus } from '../file-upload';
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
  /** Marks a successful upload, hides progress and prevents removal (unless `error` is also set). */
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
 * import type { DcFileUploadStatusMap } from '../file-upload';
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
 * Identifies the constraint that refused a selected, dropped or pasted file.
 *
 * `accept` means the file type did not match, `maxFileSize` means its size exceeded the
 * byte limit, and `maxFiles` means the selection exceeded the available count, including
 * extra files in single mode. Type and size checks precede the count check, and only one
 * reason is reported per rejected file; silently ignored duplicates have no rejection.
 */
export type DcFileUploadRejectionReason = 'accept' | 'maxFileSize' | 'maxFiles';

/**
 * Pairs a file refused during a user selection with its constraint failure.
 *
 * Rejections are emitted through the file picker's `rejected` output and shown separately
 * from the value. The refused incoming file is not added to the control value.
 */
export interface DcFileUploadRejection {
  /** Original incoming file instance that was refused. */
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
 * are inclusive and count limits are compared as supplied. The file picker enforces limits
 * on incoming selections, while validation helpers inspect the entire supplied value
 * without changing it.
 *
 * @example
 * ```ts
 * import type { DcFileUploadConstraints } from '../file-upload';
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
   * Maximum total number of files; zero permits an empty value but no additions in multiple mode.
   * Use nonnegative integers: selection checks the count before adding each file, so a fractional
   * limit can admit a final count that validation rejects. The picker exposes its count limit as
   * `maxLength` and limits single mode to one file.
   *
   * @see {@link DcFileUpload.maxLength}
   */
  readonly maxFiles?: number;
}
