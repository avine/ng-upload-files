import type { DcFileUpload } from './file-upload'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { DcFileUploadItem } from './file-upload-item/file-upload-item'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { dcFileUploadValidator } from './file-upload-validators'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { dcFileUploadViolations } from './file-upload-violations'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Describes the app-managed upload status displayed for a single file.
 *
 * A discriminated union on `state`: each state carries only its own data, so contradictory
 * combinations can't be expressed.
 * - `uploading`: a defined `progress` (0 to 100) shows a determinate bar, otherwise an
 *   indeterminate one. Reaching 100 does not imply `done`.
 * - `done`: the upload succeeded.
 * - `error`: the upload failed, with an app-translated `message`.
 *
 * Supply statuses through the component's `fileStatusMap` input; the component does not upload
 * files. Statuses are display only: they never change which files are selected or removable.
 * Make the field `readonly` while uploading so files can't be removed or added.
 *
 * `done` is meant to be transitional: once uploaded, the app moves the file out of the field,
 * for example to the component's `uploaded` list.
 *
 * @example
 * ```ts
 * import type { DcFileUploadStatus } from '@jcdfr/ng-deco/file-upload';
 *
 * const progress: DcFileUploadStatus = { state: 'uploading', progress: 40 };
 * const indeterminate: DcFileUploadStatus = { state: 'uploading' };
 * const completed: DcFileUploadStatus = { state: 'done' };
 * const failed: DcFileUploadStatus = { state: 'error', message: 'Upload failed' };
 * ```
 *
 * @see {@link DcFileUpload}
 */
export type DcFileUploadStatus =
  | {
      readonly state: 'uploading';
      /** Upload percentage from 0 to 100; omit it for an indeterminate bar. */
      readonly progress?: number;
    }
  | { readonly state: 'done' }
  | {
      readonly state: 'error';
      /** App-translated error message. */
      readonly message: string;
    };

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
 * status.update((map) => new Map(map).set(file, { state: 'uploading' }));
 * status.update((map) => new Map(map).set(file, { state: 'done' }));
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

/**
 * Lists the constraints a file list violates, as reported by `dcFileUploadViolations` and under
 * the `dcFileUpload` key of the Reactive Forms validator.
 *
 * Only failed constraints are present: `accept` and `maxFileSize` hold the offending file
 * instances (a file can appear in both), while `maxFiles` holds the configured maximum and the
 * actual list length.
 *
 * @example
 * ```ts
 * import type { DcFileUploadViolations } from '@jcdfr/ng-deco/file-upload';
 *
 * const violations: DcFileUploadViolations | undefined = control.errors?.['dcFileUpload'];
 * const tooLarge = violations?.maxFileSize?.map(({ name }) => name) ?? [];
 * ```
 *
 * @see {@link dcFileUploadViolations}
 * @see {@link dcFileUploadValidator}
 */
export interface DcFileUploadViolations {
  /** Files not matching `accept`, in list order. */
  readonly accept?: File[];
  /** Files larger than `maxFileSize`, in list order. */
  readonly maxFileSize?: File[];
  /** Configured file-count limit and actual list length, when the list exceeds it. */
  readonly maxFiles?: { readonly max: number; readonly actual: number };
}

/**
 * Describes the file metadata displayed by the file picker: name and size in bytes.
 *
 * A `File` matches it, and so does a plain object, e.g. built from a server response for a file
 * that is no longer a `File` instance.
 *
 * @example
 * ```ts
 * import type { DcFileUploadFileInfo } from '@jcdfr/ng-deco/file-upload';
 *
 * const local: DcFileUploadFileInfo = new File(['content'], 'notes.txt');
 * const remote: DcFileUploadFileInfo = { name: 'report.pdf', size: 120_000 };
 * ```
 *
 * @see {@link DcFileUploadItem.file}
 * @see {@link DcFileUpload.uploaded}
 */
export interface DcFileUploadFileInfo {
  /** File name, displayed and used in accessible labels. */
  readonly name: string;
  /** File size in bytes, displayed with the application locale. */
  readonly size: number;
}

/**
 * Identifies the meaning of a file item's action button; a file item without action has no button.
 *
 * `remove` takes the file out of a selection (close icon, remove label); `dismiss` hides an
 * uploaded file once seen (check icon, dismiss label).
 */
export type DcFileUploadItemAction = 'remove' | 'dismiss';
