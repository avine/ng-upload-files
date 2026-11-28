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
import type { DcFileUploadStatus } from '../file-upload-types';

/**
 * Displays a file's name, localized size and optional upload status with a configurable removal action.
 *
 * Accepts a `File` or any object with `name` and `size` properties; no file contents are read
 * or previewed. Progress is determinate when `progress` is supplied and indeterminate for
 * `uploading` alone, and is hidden when `done` or a nonempty `error` is set.
 *
 * The removal button is hidden by default. Enabling it only emits a request: the consumer
 * removes the file and decides whether removal is allowed, including during uploads.
 * Completion text and removal labels use `DC_FILE_UPLOAD_INTL` and are initially empty
 * until application internationalization supplies them.
 *
 * @example
 * Display upload progress.
 * ```html
 * <dc-file-upload-item [file]="file" [status]="{ progress: 40 }" />
 * ```
 *
 * @example
 * Display a removable file after upload.
 * ```html
 * <dc-file-upload-item
 *   [file]="file"
 *   [status]="{ done: true }"
 *   canRemove
 *   (remove)="removeFile(file)"
 * />
 * ```
 *
 * @see {@link DC_FILE_UPLOAD_INTL}
 */
@Component({
  selector: 'dc-file-upload-item',
  host: {
    class: 'dc-file-upload-item',
    '[class.dc-status--danger]': '!!status()?.error',
    '[class.dc-status--success]': '!!status()?.done && !status()?.error',
  },
  imports: [MatIconButton, MatIcon, MatProgressBar /*, DcIcon */],
  styleUrl: './file-upload-item.scss',
  templateUrl: './file-upload-item.html',
  encapsulation: ViewEncapsulation.None,
})
export class DcFileUploadItem {
  protected intl = inject(DC_FILE_UPLOAD_INTL);

  private localeId = inject(LOCALE_ID);

  /** Required file metadata; `size` is in bytes and `name` labels the progress bar and removal action. */
  file = input.required<{ name: string; size: number }>();

  /**
   * Optional app-managed progress, completion or error state; unset by default.
   *
   * @see {@link DcFileUploadStatus}
   */
  status = input<DcFileUploadStatus>();

  /** Neutral note shown when the status has neither an error nor `done`; unset by default. */
  hint = input<string>();

  /** Uses rejection icons instead of ordinary file and error icons; false by default. */
  rejected = input(false, { transform: booleanAttribute });

  /** Shows the removal button when true, independently of upload status; false by default. */
  canRemove = input(false, { transform: booleanAttribute });

  /** Emits when the removal button is activated without changing file metadata or status. */
  remove = output<void>();

  /** Shows the include button, which moves a rejected file into the selection; false by default. */
  canInclude = input(false, { transform: booleanAttribute });

  /** Emits when the include button is activated. */
  include = output<void>();

  protected formatSize(bytes: number): string {
    // THIS IS TRICKY: in case `localeId` is an instance of `DcLocaleId` class, we need to explicitly call `.toString()`
    // to expose the `DcLocaleId.value()` signal as a dependency of this `computed` signal.
    return dcFileFormatSize(bytes, this.localeId.toString());
  }
}
