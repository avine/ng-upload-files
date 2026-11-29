import {
  booleanAttribute,
  Component,
  inject,
  input,
  LOCALE_ID,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { dcFileFormatSize } from '../../file';
//import { DcIcon } from '../../icon';
import { DC_FILE_UPLOAD_INTL } from '../../intl';
import type {
  DcFileUploadFileInfo,
  DcFileUploadItemAction,
  DcFileUploadStatus,
} from '../file-upload-types';

/**
 * Displays a file's name, localized size and optional upload status with a configurable removal action.
 *
 * Accepts a `File` or any object with `name` and `size` properties; no file contents are read
 * or previewed. The `uploading` state shows a progress bar, determinate when `progress` is
 * supplied; the `done` and `error` states show a success or error message instead.
 *
 * The removal button is hidden by default. Enabling it only emits a request: the consumer
 * removes the file and decides whether removal is allowed, including during uploads.
 * Completion text and removal labels use `DC_FILE_UPLOAD_INTL` and are initially empty
 * until application internationalization supplies them.
 *
 * @example
 * Display upload progress.
 * ```html
 * <dc-file-upload-item [file]="file" [status]="{ state: 'uploading', progress: 40 }" />
 * ```
 *
 * @example
 * Display a removable file after upload.
 * ```html
 * <dc-file-upload-item
 *   [file]="file"
 *   [status]="{ state: 'done' }"
 *   canRemove
 *   (remove)="removeFile(file)"
 * />
 * ```
 *
 * @example
 * Display an uploaded file the user dismisses once seen.
 * ```html
 * <dc-file-upload-item
 *   [file]="file"
 *   [status]="{ state: 'done' }"
 *   action="dismiss"
 *   canRemove
 *   (remove)="dismissFile(file)"
 * />
 * ```
 *
 * @see {@link DC_FILE_UPLOAD_INTL}
 */
@Component({
  selector: 'dc-file-upload-item',
  host: {
    class: 'dc-file-upload-item',
    '[class.dc-status--danger]': "status()?.state === 'error'",
    '[class.dc-status--success]': "status()?.state === 'done'",
  },
  imports: [MatIconButton, MatIcon, MatProgressBar /*, DcIcon */],
  styleUrl: './file-upload-item.scss',
  templateUrl: './file-upload-item.html',
  encapsulation: ViewEncapsulation.None,
})
export class DcFileUploadItem {
  protected intl = inject(DC_FILE_UPLOAD_INTL);

  private localeId = inject(LOCALE_ID);

  /**
   * Required file metadata, a `File` or a plain object; `size` is in bytes and `name` labels the
   * progress bar and removal action.
   *
   * @see {@link DcFileUploadFileInfo}
   */
  file = input.required<DcFileUploadFileInfo>();

  /**
   * Optional app-managed progress, completion or error state; unset by default.
   *
   * @see {@link DcFileUploadStatus}
   */
  status = input<DcFileUploadStatus>();

  /** Uses rejection icons instead of ordinary file and error icons; false by default. */
  rejected = input(false, { transform: booleanAttribute });

  /** Shows the removal button when true, independently of upload status; false by default. */
  canRemove = input(false, { transform: booleanAttribute });

  /**
   * Meaning of the removal button: `remove` (default) takes the file out of a selection, while
   * `dismiss` hides an uploaded file once seen, with a check icon and a dismiss label.
   * Both emit `remove`.
   *
   * @see {@link DcFileUploadItemAction}
   */
  action = input<DcFileUploadItemAction>('remove');

  /** Emits when the removal button is activated without changing file metadata or status. */
  remove = output<void>();

  protected formatSize(bytes: number): string {
    // THIS IS TRICKY: in case `localeId` is an instance of `DcLocaleId` class, we need to explicitly call `.toString()`
    // to expose the `DcLocaleId.value()` signal as a dependency of this `computed` signal.
    return dcFileFormatSize(bytes, this.localeId.toString());
  }
}
