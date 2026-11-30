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
 * Displays a file's name, localized size and optional upload status with an optional remove or dismiss action.
 *
 * Accepts a `File` or any object with `name` and `size` properties; no file contents are read
 * or previewed. The `uploading` state shows a progress bar, determinate when `progress` is
 * supplied; the `done` and `error` states show a success or error message instead.
 *
 * The action button is shown only when `action` is set. Activating it only emits `actionClick`:
 * the consumer removes or dismisses the file and decides whether the action is allowed,
 * including during uploads. Completion text and action labels use `DC_FILE_UPLOAD_INTL` and are
 * initially empty until application internationalization supplies them.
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
 *   action="remove"
 *   (actionClick)="removeFile(file)"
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
 *   (actionClick)="dismissFile(file)"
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
   * progress bar and action button.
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

  /**
   * Action button, independent of the upload status; unset by default, without button.
   * `remove` takes the file out of a selection (close icon, remove label), while `dismiss` hides
   * an uploaded file once seen (check icon, dismiss label).
   *
   * @see {@link DcFileUploadItemAction}
   */
  action = input<DcFileUploadItemAction>();

  /** Emits when the action button is activated, without changing file metadata or status. */
  actionClick = output<void>();

  protected formatSize(bytes: number): string {
    // THIS IS TRICKY: in case `localeId` is an instance of `DcLocaleId` class, we need to explicitly call `.toString()`
    // to expose the `DcLocaleId.value()` signal as a dependency of this `computed` signal.
    return dcFileFormatSize(bytes, this.localeId.toString());
  }
}
