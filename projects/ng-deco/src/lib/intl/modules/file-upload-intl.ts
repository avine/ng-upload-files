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
 * import { DC_INTL_CONFIG_EN, type DcFileUploadIntl } from '../intl';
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
  /** Drop-zone hint shown when no drag is active. */
  dropHint: string;
  /** Drop-zone hint shown while files are dragged over the zone. */
  dropActiveHint: string;
  filesSelectionHint: string;
  /**
   * Formats the selected-file count displayed in readonly mode.
   *
   * @param count Total number of selected files, including zero.
   */
  filesSelectedHint: (count: number) => string;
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
   * Formats the accessible name of the button moving a rejected file into the selection,
   * once it fits the current constraints.
   *
   * @param fileName Name of the file to include.
   */
  include: (fileName: string) => string;
  /** Note shown on a rejected file that now fits the current constraints and can be included. */
  includable: string;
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
   * Formats the live announcement after files are added to the selection.
   *
   * @param count Number of newly added files, not the total selection size.
   */
  filesAdded: (count: number) => string;
  /**
   * Formats the live announcement after a selected file is removed.
   *
   * @param fileName Name of the removed file.
   */
  fileRemoved: (fileName: string) => string;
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
 * import { DC_FILE_UPLOAD_INTL, DC_INTL_CONFIG_EN } from '../intl';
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
      dropHint: '',
      dropActiveHint: '',
      filesSelectionHint: '',
      filesSelectedHint: () => '',
      acceptedTypes: () => '',
      maxFileSize: () => '',
      maxFiles: () => '',
      maxFilesReached: '',
      remove: () => '',
      include: () => '',
      includable: '',
      uploaded: '',
      rejectedAccept: '',
      rejectedMaxFileSize: () => '',
      rejectedMaxFiles: () => '',
      filesAdded: () => '',
      fileRemoved: () => '',
    }),
});
