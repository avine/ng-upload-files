import { LiveAnnouncer, _IdGenerator } from '@angular/cdk/a11y';
import {
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { DcFileDrop, dcFileFormatAccept, dcFileFormatSize } from '../file';
import { DC_FILE_UPLOAD_INTL } from '../intl';
import { DcAvatar } from '../avatar';
import { DcTileModule } from '../tile';
import { _mergeFiles } from './_file-upload-merge';
import { _fileConstraintViolation, _numberOrUndefined } from './_file-upload-utils';
import { DcFileUploadItem } from './file-upload-item/file-upload-item';
import type {
  DcFileUploadRejection,
  DcFileUploadRejectionReason,
  DcFileUploadStatus,
  DcFileUploadStatusMap,
} from './file-upload-types';
import type { dcFileUploadValidator } from './file-upload-validators'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Selects files through a picker, drag and drop or paste, with a file list and upload status display.
 *
 * The value is a plain `File[]`; the component never uploads files or previews their contents.
 * The app performs uploads and can supply progress, completion or error states through
 * `fileStatus`, keyed by the same `File` instances as the value.
 *
 * The field holds the files waiting to be sent: it is not meant to display server-side files.
 * Show already uploaded files in a separate list, move successfully uploaded files there and
 * reset the field (e.g. `form.files().reset([])`) so it is neither touched nor invalid.
 *
 * Supports Signal Forms (`[formField]`), Reactive Forms (`[formControl]`) and two-way
 * `[(value)]` binding. Selection constraints reject incoming files but do not validate or
 * remove files supplied externally. Use form validators for value validation, including
 * a minimum length of one when at least one file is required.
 *
 * Multiple selection is enabled by default. Single mode replaces the current file with the
 * first accepted file. Disabled and readonly states prevent additions and removals; files
 * being uploaded or already uploaded cannot be removed, failed uploads can. Readonly mode keeps the list and status
 * display visible and replaces the selection controls with a selected-file count.
 *
 * Form errors with messages appear when both `invalid` and `touched` are true. Selection
 * rejections are listed with the files and announced with additions to assistive technology.
 * A rejected file gets an include button once a slot is free and it matches the current
 * `accept` and `maxFileSize`.
 *
 * Constraints may change at any time. Rejections show their reason against the current
 * constraints, and selected files that no longer match `accept` or `maxFileSize` are flagged
 * with an error (unless they are being uploaded or uploaded) without leaving the value. As the
 * component can't make its form invalid, add `dcValidateFileUpload()` to the schema.
 * Changing `maxLength` or `multiple` does not trim the value either.
 *
 * When removing, dismissing or including a file makes the focused
 * button disappear, focus moves to the zone.
 * Configure application internationalization to supply the initially empty control labels
 * and message formatters in `DC_FILE_UPLOAD_INTL`.
 *
 * @example
 * Bind a file array without a form.
 * ```html
 * <dc-file-upload label="Attachments" [(value)]="files" />
 * ```
 *
 * @example
 * Apply selection constraints to a Signal Forms field and display app-managed upload states.
 * ```html
 * <dc-file-upload
 *   label="Attachments"
 *   accept="image/*,.pdf"
 *   [maxFileSize]="5_000_000"
 *   [formField]="form.attachments"
 *   [fileStatus]="uploadStatus()"
 * />
 * ```
 *
 * @see {@link dcFileUploadValidator}
 * @see {@link DC_FILE_UPLOAD_INTL}
 */
@Component({
  selector: 'dc-file-upload',
  host: {
    class: 'dc-file-upload',
    '[class.dc-file-upload--disabled]': 'disabled()',
    '[class.dc-file-upload--readonly]': 'readonly()',
    '[class.dc-file-upload--invalid]': 'showErrors()',
    '[class.dc-file-upload--dragging]': 'fileDrop()?.dragging()',
    '(focusout)': 'onFocusOut($event)',
  },
  imports: [MatButton, MatIcon, DcAvatar, DcFileDrop, DcFileUploadItem, DcTileModule],
  templateUrl: './file-upload.html',
  styleUrl: './file-upload.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DcFileUpload implements FormValueControl<File[]> {
  // ----- Form value control API -----

  /** Selected files, initially empty; supports two-way binding through `[(value)]`. */
  value = model<File[]>([]);

  /** Disables selection and removal while keeping files visible; false by default. */
  disabled = input(false, { transform: booleanAttribute });

  /** Shows the selected-file count and hides selection and removal controls; false by default. */
  readonly = input(false, { transform: booleanAttribute });

  /** Displays a required marker beside the label without validating the value; false by default. */
  required = input(false, { transform: booleanAttribute });

  /** Form validity state; enables error styling and messages when touched, and is false by default. */
  invalid = input(false, { transform: booleanAttribute });

  /** Form interaction state used with `invalid` to show errors; false by default. */
  touched = input(false, { transform: booleanAttribute });

  /** Form errors, initially empty; only nonempty messages are displayed when invalid and touched. */
  errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  /**
   * Maximum number of selectable files, optionally supplied by a Signal Forms `maxLength` rule.
   *
   * Unset by default: multiple mode is unlimited and single mode allows one file. Zero blocks
   * additions, negative values are treated as zero, and any positive value allows one file in
   * single mode. Reaching the limit blocks the picker, drop and paste without removing existing
   * files or emitting rejections; changing the limit does not trim the value.
   * Use integer counts: multiple mode checks the count before each addition, so a fractional
   * limit can allow a final count above the configured value.
   */
  maxLength = input(undefined, { transform: _numberOrUndefined });

  /**
   * Emits after a processed selection, selected-file removal, rejected-file inclusion or focus
   * leaving the component.
   * Opening the picker and dismissing a rejection do not emit.
   */
  touch = output<void>();

  // ----- Component API -----

  protected intl = inject(DC_FILE_UPLOAD_INTL);

  private localeId = inject(LOCALE_ID);

  private hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private announcer = inject(LiveAnnouncer);

  private injector = inject(Injector);

  /** Optional visible label used as the accessible name of the selection group and file list. */
  label = input<string>();

  /**
   * Allows multiple files by default; false replaces the value with the first accepted file.
   * Changing modes does not trim files already in the value.
   */
  multiple = input(true, { transform: booleanAttribute });

  /**
   * Accepted file types in native `accept` syntax, such as `'image/*,.pdf'`; empty by default.
   * Applied to the picker and checked for selected, dropped or pasted files. When it changes,
   * selected files that no longer match are flagged, not removed.
   */
  accept = input('');

  /** Optional accepted-types hint replacing the formatted `accept` text without changing filtering. */
  acceptLabel = input<string>();

  /**
   * Maximum size of an incoming file in bytes, inclusive; unset by default with no size limit.
   * When it changes, selected files that no longer match are flagged, not removed.
   */
  maxFileSize = input(undefined, { transform: _numberOrUndefined });

  /**
   * App-managed upload states keyed by the same `File` instances as the value; unset by default.
   * Displays progress, completion and errors, and prevents removal while an upload is in flight.
   *
   * @see {@link DcFileUploadStatusMap}
   */
  fileStatus = input<DcFileUploadStatusMap>(); // TODO: Renaming?

  /**
   * Emits files refused during a processed selection by type, size or file-count constraints.
   * Rejected files never enter the value; ignored duplicates and blocked selections do not emit.
   *
   * @see {@link DcFileUploadRejection}
   */
  rejected = output<DcFileUploadRejection[]>();

  private zone = viewChild.required<ElementRef<HTMLElement>>('zone');

  protected fileDrop = viewChild(DcFileDrop);

  private fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  private id = inject(_IdGenerator).getId('dc-file-upload-');
  protected labelId = `${this.id}-label`;
  protected hintId = `${this.id}-hint`;
  protected errorId = `${this.id}-error`;

  /** Last value written by the component itself, to tell its own updates from external ones. */
  private selfWrittenValue?: readonly File[];

  private selfSetValue(value: File[]): void {
    this.selfWrittenValue = value;
    this.value.set(value);
  }

  /**
   * Rejections from the last processed selection, dismissible individually. Kept on file removal,
   * cleared when the value is replaced externally (e.g. reset after a successful upload).
   */
  protected rejections = linkedSignal<readonly File[], DcFileUploadRejection[]>({
    source: this.value,
    computation: (value, previous) =>
      value === this.selfWrittenValue ? (previous?.value ?? []) : [],
  });

  protected interactive = computed(() => !this.disabled() && !this.readonly());

  private effectiveMaxFiles = computed(() => {
    const maxLength = this.maxLength();
    if (maxLength === undefined) {
      return this.multiple() ? undefined : 1;
    }
    const safeMaxLength = Math.max(0, maxLength);
    return this.multiple() ? safeMaxLength : safeMaxLength === 0 ? 0 : 1;
  });

  protected maxFilesReached = computed(() => {
    const maxFiles = this.effectiveMaxFiles();
    return this.multiple()
      ? maxFiles !== undefined && this.value().length >= maxFiles
      : maxFiles === 0;
  });

  protected canAddFiles = computed(() => this.interactive() && !this.maxFilesReached());

  protected constraintHints = computed(() => {
    const hints: string[] = [];

    const accept = this.acceptLabel() ?? dcFileFormatAccept(this.accept());
    if (accept) {
      hints.push(this.intl().acceptedTypes(accept));
    }

    const maxFileSize = this.maxFileSize();
    if (maxFileSize !== undefined) {
      hints.push(this.intl().maxFileSize(this.formatSize(maxFileSize)));
    }

    const maxFiles = this.effectiveMaxFiles();
    if (this.maxFilesReached()) {
      hints.push(this.intl().maxFilesReached);
    } else if (this.multiple() && maxFiles !== undefined) {
      hints.push(this.intl().maxFiles(maxFiles));
    }

    return hints;
  });

  protected showErrors = computed(() => this.invalid() && this.touched());

  protected rejectionError(reason: DcFileUploadRejectionReason) {
    switch (reason) {
      case 'accept': {
        return this.intl().rejectedAccept;
      }
      case 'maxFileSize': {
        return this.intl().rejectedMaxFileSize(this.formatSize(this.maxFileSize() ?? 0));
      }
      case 'maxFiles': {
        return this.intl().rejectedMaxFiles(this.effectiveMaxFiles() ?? 1);
      }
    }
  }

  /** Errors coming from the form. Errors without message can't be displayed and are skipped. */
  protected errorMessages = computed(() =>
    this.errors()
      .map(({ message }) => message)
      .filter((message): message is string => !!message),
  );

  protected describedBy = computed(() => {
    const ids = [this.hintId];
    if (this.showErrors() && this.errorMessages().length) {
      ids.push(this.errorId);
    }
    return ids.join(' ');
  });

  /**
   * `true` while the native file dialog is open. Opening it blurs the window, which fires a
   * `focusout` that must not mark the field as touched.
   */
  private pickerOpen = false;

  protected showPicker(): void {
    if (!this.canAddFiles()) {
      return;
    }
    this.pickerOpen = true;
    this.fileInput().nativeElement.click();
  }

  protected onPickerCancel(): void {
    this.pickerOpen = false;
  }

  protected onInputChange(event: Event): void {
    this.pickerOpen = false;
    const input = event.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? []));
    // Reset so selecting the same file again still triggers a change event.
    input.value = '';
  }

  protected onFocusOut(event: FocusEvent): void {
    if (this.pickerOpen) {
      return;
    }
    const next = event.relatedTarget as Node | null;
    if (!next || !this.hostElement.contains(next)) {
      this.touch.emit();
    }
  }

  /** Adds files from the picker, a drop or a paste. */
  protected addFiles(files: readonly File[]): void {
    if (!this.canAddFiles() || files.length === 0) {
      return;
    }

    const prevFiles = this.value();

    const { files: nextFiles, rejections } = _mergeFiles(prevFiles, files, {
      accept: this.accept(),
      maxFileSize: this.maxFileSize(),
      maxFiles: this.effectiveMaxFiles(),
      multiple: this.multiple(),
    });

    this.rejections.set(rejections);
    if (rejections.length) {
      this.rejected.emit(rejections);
    }

    const changed =
      nextFiles.length !== prevFiles.length ||
      nextFiles.some((file, index) => file !== prevFiles[index]);
    if (changed) {
      this.selfSetValue(nextFiles);
    }

    const announcements: string[] = [];
    const addedFileCount = nextFiles.filter((file) => !prevFiles.includes(file)).length;
    if (addedFileCount) {
      announcements.push(this.intl().filesAdded(addedFileCount));
    }
    for (const rejection of rejections) {
      announcements.push(`${rejection.file.name}: ${this.rejectionError(rejection.reason)}`);
    }
    if (announcements.length) {
      // LiveAnnouncer replaces pending messages: announce the whole selection in one call.
      this.announcer.announce(announcements.join('. '), 'polite');
    }

    this.touch.emit();
  }

  /** Removes an eligible file and focuses the zone after rendering. */
  protected removeFile(file: File): void {
    if (!this.canRemove(file)) {
      return;
    }
    this.selfSetValue(this.value().filter((other) => other !== file));
    this.announcer.announce(this.intl().fileRemoved(file.name));
    this.focusZone();
    this.touch.emit();
  }

  /** Current per-file constraints, read again whenever they change. */
  private fileConstraints = computed(() => ({
    accept: this.accept(),
    maxFileSize: this.maxFileSize(),
  }));

  /**
   * Whether the value has room for one more file. Unlike `maxFilesReached`, single mode counts
   * its only slot: it is free only when no file is selected (replacing is not including).
   */
  private hasFreeSlot = computed(() => {
    const maxFiles = this.effectiveMaxFiles();
    return maxFiles === undefined || this.value().length < maxFiles;
  });

  /**
   * Why a rejected file is still out of the selection, evaluated against the current
   * constraints rather than those of its selection: format, then size, then a missing slot.
   * `undefined` when it now fits. The stored `reason` is only what `rejected` emitted.
   */
  protected currentRejectionReason({
    file,
  }: DcFileUploadRejection): DcFileUploadRejectionReason | undefined {
    return (
      _fileConstraintViolation(file, this.fileConstraints()) ??
      (this.hasFreeSlot() ? undefined : ('maxFiles' as const))
    );
  }

  /** Whether a rejected file can be moved into the selection: it fits the current constraints. */
  protected canIncludeRejection(rejection: DcFileUploadRejection): boolean {
    return this.interactive() && !this.currentRejectionReason(rejection);
  }

  /**
   * Status displayed for a selected file: the app's upload status while uploading or once
   * uploaded, otherwise an error when the file no longer matches the current `accept` or
   * `maxFileSize` (more actionable than an upload error, as a retry would fail), otherwise the
   * app's status. Display only: add `dcValidateFileUpload()` to the schema for the form to be
   * invalid too.
   */
  protected displayedStatusOf(file: File): DcFileUploadStatus | undefined {
    const status = this.fileStatus()?.get(file);
    if (this.isUploadingOrDone(status)) {
      return status;
    }
    const violation = _fileConstraintViolation(file, this.fileConstraints());
    return violation ? { error: this.rejectionError(violation) } : status;
  }

  /** Moves a rejected file into the selection and focuses the zone after rendering. */
  protected includeRejection(rejection: DcFileUploadRejection): void {
    if (!this.canIncludeRejection(rejection)) {
      return;
    }
    const { file } = rejection;
    const prevFiles = this.value();
    const { files: nextFiles } = _mergeFiles(prevFiles, [file], {
      accept: this.accept(),
      maxFileSize: this.maxFileSize(),
      maxFiles: this.effectiveMaxFiles(),
      multiple: this.multiple(),
    });
    if (!nextFiles.includes(file)) {
      return;
    }

    this.selfSetValue(nextFiles);
    this.removeRejection(rejection);
    this.announcer.announce(this.intl().filesAdded(1));
    this.touch.emit();
  }

  /** Dismisses a rejection and focuses the zone after rendering. */
  protected removeRejection(rejection: DcFileUploadRejection): void {
    this.rejections.update((rejections) => rejections.filter((other) => other !== rejection));
    this.focusZone();
  }

  /**
   * Single focus rule: when the focused control is about to disappear (its list item is
   * removed or moved), focus goes to the zone after rendering, so it never ends on `<body>`.
   * The zone is always rendered and focusable (`tabindex="-1"`), whatever the limit or state.
   */
  private focusZone(): void {
    afterNextRender(() => this.zone().nativeElement.focus(), { injector: this.injector });
  }

  /**
   * Allows removal only when interactive and the file is neither being uploaded nor uploaded:
   * removing it from the field would not delete it on the server. Failed uploads stay removable.
   */
  protected canRemove(file: File): boolean {
    return this.interactive() && !this.isUploadingOrDone(this.fileStatus()?.get(file));
  }

  /** Whether a status describes an upload in progress or done, without error. */
  private isUploadingOrDone(status: DcFileUploadStatus | undefined): boolean {
    return (
      !!status &&
      !status.error &&
      (!!status.uploading || status.progress !== undefined || !!status.done)
    );
  }

  private formatSize(bytes: number): string {
    // THIS IS TRICKY: in case `localeId` is an instance of `DcLocaleId` class, we need to explicitly call `.toString()`
    // to expose the `DcLocaleId.value()` signal as a dependency of this `computed` signal.
    return dcFileFormatSize(bytes, this.localeId.toString());
  }
}
