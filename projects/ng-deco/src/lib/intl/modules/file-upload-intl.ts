import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines file-picker labels, constraint and rejection messages, and accessible announcements.
 *
 * Size arguments are already formatted for display; accepted-type text is formatted by the picker
 * or supplied through its `acceptLabel` input. Formatters return plain text, not HTML.
 * Application-provided field labels, validation messages and upload errors are not translated here.
 *
 * @example
 * Customize the browse label while keeping the remaining English messages.
 * ```ts
 * import { DC_INTL_CONFIG_EN, type DcFileUploadIntl } from '@jcdfr/ng-deco/intl';
 *
 * const labels: DcFileUploadIntl = {
 *   ...DC_INTL_CONFIG_EN.fileUpload,
 *   browse: 'Choose files',
 * };
 * ```
 *
 * @see {@link DC_FILE_UPLOAD_INTL}
 */
export interface DcFileUploadIntl {
  /** Visible label of the button that opens the native file picker. */
  browse: string;
  /**
   * Formats the drop-zone hint shown when no drag is active, on devices with a fine pointer.
   *
   * @param multiple Whether several files can be selected, or a single one.
   */
  dropHint: (multiple: boolean) => string;
  /**
   * Formats the drop-zone hint shown while files are dragged over the zone.
   *
   * @param multiple Whether several files can be selected, or a single one.
   */
  dropActiveHint: (multiple: boolean) => string;
  /**
   * Formats the selection hint replacing the drop hint on touch devices, without drag and drop.
   *
   * @param multiple Whether several files can be selected, or a single one.
   */
  filesSelectionHint: (multiple: boolean) => string;
  /**
   * Formats the selected-file count displayed in readonly mode.
   *
   * @param count Total number of selected files, including zero.
   */
  filesSelectedHint: (count: number) => string;
  /**
   * Visually hidden description of a required field, announced with the constraint hints by
   * assistive technology; the visible required marker is hidden from it.
   */
  required: string;
  /**
   * Formats the accepted-file-types constraint hint.
   *
   * @param types Display text derived from `accept` or provided through `acceptLabel`.
   */
  acceptedTypes: (types: string) => string;
  /**
   * Formats the per-file size-limit hint.
   *
   * @param size Maximum file size already formatted with a unit and the application locale.
   */
  maxFileSize: (size: string) => string;
  /**
   * Formats the file-count limit hint in multiple mode before the limit is reached.
   *
   * @param max Effective maximum number of selected files.
   */
  maxFiles: (max: number) => string;
  /** Constraint hint shown when the file-count limit prevents additions. */
  maxFilesReached: string;
  /**
   * Formats the accessible name of a selected or rejected file's remove button.
   *
   * @param fileName Name of the file to remove.
   */
  remove: (fileName: string) => string;
  /**
   * Formats the accessible name of an uploaded file's dismiss button.
   *
   * @param fileName Name of the file to dismiss from the uploaded list.
   */
  dismiss: (fileName: string) => string;
  /** Status text shown when the application marks a file upload as done. */
  uploaded: string;
  /** Rejection message for a file that does not match the accepted types. */
  rejectedAccept: string;
  /**
   * Formats the rejection message for a file exceeding the per-file size limit.
   *
   * @param maxSize Maximum file size already formatted with a unit and the application locale.
   */
  rejectedMaxFileSize: (maxSize: string) => string;
  /**
   * Formats the rejection message for a file exceeding the file-count limit.
   *
   * @param max Effective maximum number of selected files.
   */
  rejectedMaxFiles: (max: number) => string;
  /**
   * Formats the live announcement after files enter the selection.
   *
   * @param count Number of newly added files, not the total selection size.
   */
  filesAdded: (count: number) => string;
  /**
   * Formats the live announcement after a selected or rejected file is removed from the list.
   *
   * @param fileName Name of the removed file.
   */
  fileRemoved: (fileName: string) => string;
  /**
   * Formats the live announcement after an uploaded file is dismissed from the uploaded list.
   *
   * @param fileName Name of the dismissed file.
   */
  fileDismissed: (fileName: string) => string;
  /**
   * Formats the live announcement for a file rejected by a selection or whose rejection reason
   * changed.
   *
   * @param fileName Name of the rejected file.
   * @param reason Localized rejection message (`rejectedAccept`, `rejectedMaxFileSize` or
   * `rejectedMaxFiles`), as displayed on the file.
   */
  fileRejected: (fileName: string, reason: string) => string;
  /**
   * Formats the live announcement for a selected file moved to the rejections by a constraint
   * change (e.g. a stricter `accept` or a lower file-count limit).
   *
   * @param fileName Name of the excluded file.
   * @param reason Localized rejection message, as displayed on the file.
   */
  fileExcluded: (fileName: string, reason: string) => string;
  /**
   * Formats the result of an upload, e.g. "2 files uploaded, 1 failed". Not used by the
   * component, which doesn't announce external value writes: the app announces it once every
   * upload is over, with its own mechanism (`LiveAnnouncer`, snack bar…).
   *
   * @param uploaded Number of files uploaded successfully.
   * @param failed Number of failed uploads.
   */
  uploadSummary: (uploaded: number, failed: number) => string;
}

/**
 * Provides a root-scoped writable signal containing file-picker labels and message formatters.
 *
 * Initial labels are empty and every formatter returns an empty string.
 * Configure the signal through application-level internationalization providers, or replace its
 * complete value in an Angular injection context. Direct updates can be overwritten when the
 * internationalization service next applies a locale configuration.
 *
 * @example
 * Replace only the file-picker messages without changing the selected locale.
 * ```ts
 * import { inject } from '@angular/core';
 * import { DC_FILE_UPLOAD_INTL, DC_INTL_CONFIG_EN } from '@jcdfr/ng-deco/intl';
 *
 * const labels = inject(DC_FILE_UPLOAD_INTL);
 * labels.set({ ...DC_INTL_CONFIG_EN.fileUpload, browse: 'Choose files' });
 * ```
 *
 * @see {@link DcFileUploadIntl}
 * @see {@link provideDcIntl}
 */
export const DC_FILE_UPLOAD_INTL = new InjectionToken('DC_FILE_UPLOAD_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcFileUploadIntl>({
      browse: '',
      dropHint: () => '',
      dropActiveHint: () => '',
      filesSelectionHint: () => '',
      filesSelectedHint: () => '',
      required: '',
      acceptedTypes: () => '',
      maxFileSize: () => '',
      maxFiles: () => '',
      maxFilesReached: '',
      remove: () => '',
      dismiss: () => '',
      uploaded: '',
      rejectedAccept: '',
      rejectedMaxFileSize: () => '',
      rejectedMaxFiles: () => '',
      filesAdded: () => '',
      fileRemoved: () => '',
      fileDismissed: () => '',
      fileRejected: () => '',
      fileExcluded: () => '',
      uploadSummary: () => '',
    }),
});
