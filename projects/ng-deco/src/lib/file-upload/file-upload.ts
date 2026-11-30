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
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { DcFileDrop, dcFileFormatAccept, dcFileFormatSize } from '../file';
import { DC_FILE_UPLOAD_INTL } from '../intl';
import { DcAvatar } from '../avatar';
import { DcTileModule } from '../tile';
import { _diffPartitions, _isEmptyDiff, type _PartitionDiff } from './_file-upload-diff';
import { _partitionFiles, _replaceCandidates, type _FilePartition } from './_file-upload-partition';
import { _numberOrUndefined, _sameFileList, _uniqueFiles } from './_file-upload-utils';
import { DcFileUploadItem } from './file-upload-item/file-upload-item';
import type {
  DcFileUploadRejection,
  DcFileUploadRejectionReason,
  DcFileUploadStatus,
  DcFileUploadStatusMap,
  DcFileUploadFileInfo,
} from './file-upload-types';
import type { dcFileUploadValidator, dcValidateFileUpload } from './file-upload-validators'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * The value as a list. Reactive Forms can write `null` despite the `File[]` type, e.g. when
 * resetting a nullable control: it means no file.
 */
const _fileList = (value: readonly File[] | null | undefined): readonly File[] => value ?? [];

/** Files chosen by the user, and whether they were reset from an external value write. */
interface _Candidates {
  readonly files: readonly File[];
  readonly external: boolean;
}

/**
 * Selects files through a picker, drag and drop or paste, with a file list and upload status display.
 *
 * The value is a plain `File[]`; the component never uploads files or previews their contents.
 * The app performs uploads and can supply progress, completion or error states through
 * `fileStatusMap`, keyed by the same `File` instances as the value.
 *
 * The field holds the files waiting to be sent, like a native `<input type="file">`: it can't be
 * prefilled with server-side files. Usage contract: the app makes the field `readonly` while
 * uploading, moves uploaded files out of the field, keeps the failed ones for a retry, and once
 * every file is uploaded, empties and resets the field (`form.files().reset([])` with Signal
 * Forms, whose `reset()` without argument keeps the value; `control.reset()` with Reactive
 * Forms). The component does not protect files being uploaded or uploaded by itself.
 *
 * Uploaded files can be shown in the component through the two-way `uploaded` list, displayed
 * before the value. It is not part of the value: the app appends the files uploaded by each
 * submit, and the user dismisses each one once seen, without having to before a retry.
 *
 * Supports Signal Forms (`[formField]`), Reactive Forms (`[formControl]`) and two-way
 * `[(value)]` binding. Use form validators for value validation, including a minimum length of
 * one when at least one file is required.
 *
 * The displayed lists are a pure function of the files chosen by the user (the candidates,
 * unique, in selection order) and the current constraints (`accept`, `maxFileSize`, `maxLength`,
 * `multiple`). Candidates matching `accept` and `maxFileSize` enter the value while a slot is
 * free; the others are listed as rejections with their reason. Whenever the candidates or the
 * constraints change, the value is written again, so:
 * - the value follows constraint changes, and the field may become dirty;
 * - lowering `maxLength` moves the extra files to the rejections;
 * - removing a file lets the next valid rejected candidate in;
 * - an external value write (reset, `setValue`) replaces the candidates, and is corrected when
 *   it violates the constraints;
 * - a user change always writes the value, even one adding rejections only, so a later external
 *   write of a previous instance (e.g. `control.reset()` restoring its default `[]`) is seen.
 *
 * Multiple mode (default) appends new selections to the candidates and ignores files already
 * listed. Single mode replaces the current file with the first valid incoming file, and keeps it
 * when no incoming file is valid. Disabled and readonly states prevent additions and removals.
 * Readonly mode keeps the list and status display visible and replaces the selection controls
 * with a selected-file count.
 *
 * Form errors with messages appear when both `invalid` and `touched` are true. Each change of
 * the lists made by the user or by a constraint change is announced to assistive technology in
 * a single message; the first render and external value writes are not announced.
 * When removing or dismissing a file makes the focused button disappear, focus moves to the zone.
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
 *   [fileStatusMap]="uploadStatus()"
 * />
 * ```
 *
 * @see {@link dcValidateFileUpload}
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

  /**
   * Selected files, initially empty; supports two-way binding through `[(value)]`.
   * Always holds the candidates matching the current constraints: an external value violating
   * them is corrected. A `null` value, e.g. written by the reset of a nullable Reactive Forms
   * control, is treated as an empty list and kept as is.
   */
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
   * Maximum number of files, optionally supplied by a Signal Forms `maxLength` rule.
   *
   * Unset by default: multiple mode is unlimited and single mode allows one file. Zero allows no
   * file in both modes (e.g. an exhausted quota), negative values are treated as zero, and any
   * positive value allows one file in single mode. Reaching the limit blocks the picker, drop
   * and paste. Lowering the limit moves the extra files from the value to the rejections.
   * Use integer counts: a fractional limit lets the value grow to the next integer.
   */
  maxLength = input(undefined, { transform: _numberOrUndefined });

  /**
   * Emits after a processed selection, a selected-file removal or focus leaving the component
   * from one of its field controls. Opening the picker, dismissing a rejection or an uploaded
   * file, and focus leaving from the zone or the uploaded list do not emit. After a selection or a
   * removal, it is emitted once the value is updated.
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
   * Allows multiple files by default; false keeps at most one file, and a new selection replaces
   * it. Switching to single mode moves the extra files to the rejections.
   */
  multiple = input(true, { transform: booleanAttribute });

  /**
   * Accepted file types in native `accept` syntax, such as `'image/*,.pdf'`; empty by default.
   * Applied to the picker and to dropped or pasted files. When it changes, files that no longer
   * match move from the value to the rejections, and rejected files that now match come back.
   */
  accept = input('');

  /** Optional accepted-types hint replacing the formatted `accept` text without changing filtering. */
  acceptLabel = input<string>();

  /**
   * Maximum size of a file in bytes, inclusive; unset by default with no size limit.
   * When it changes, files move between the value and the rejections like for `accept`.
   */
  maxFileSize = input(undefined, { transform: _numberOrUndefined });

  /**
   * App-managed upload states keyed by the same `File` instances as the value; unset by default.
   * Display only (uploading with optional progress, done, error): it has no influence on the
   * selection.
   * Make the field `readonly` while uploading.
   *
   * @see {@link DcFileUploadStatusMap}
   */
  fileStatusMap = input<DcFileUploadStatusMap>();

  /**
   * Emits the incoming files refused by a user selection (picker, drop or paste) by type, size or
   * file-count constraints. Files moved out of the value by a constraint change, ignored
   * duplicates and blocked selections do not emit. Emitted once the value holds the accepted
   * files of the same selection.
   *
   * @see {@link DcFileUploadRejection}
   */
  rejected = output<DcFileUploadRejection[]>();

  /**
   * Files uploaded by the app, initially empty; supports two-way binding through `[(uploaded)]`.
   *
   * Listed before the value with a done status, they are not part of the value: they don't count
   * toward `maxLength` and are not validated. The app appends the files uploaded by each submit
   * (replacing the list would drop the ones not dismissed yet); the user dismisses each file
   * once seen, which writes a new array without it. Dismissing is allowed in readonly mode,
   * as it doesn't change the value, but not when disabled. It does not mark the field as touched.
   *
   * Items are matched by object identity: create one object per uploaded file, even when two
   * files share the same name (e.g. `files.map(({ name, size }) => ({ name, size }))`).
   *
   * @see {@link DcFileUploadFileInfo}
   */
  uploaded = model<DcFileUploadFileInfo[]>([]);

  private zone = viewChild.required<ElementRef<HTMLElement>>('zone');

  protected fileDrop = viewChild(DcFileDrop);

  private fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  private id = inject(_IdGenerator).getId('dc-file-upload-');
  protected labelId = `${this.id}-label`;
  protected hintId = `${this.id}-hint`;
  protected requiredId = `${this.id}-required`;
  protected errorId = `${this.id}-error`;

  /** Last value written by the component itself, to tell its own updates from external ones. */
  private selfWrittenValue?: readonly File[];

  private selfSetValue(value: File[]): void {
    this.selfWrittenValue = value;
    this.value.set(value);
  }

  /**
   * Write-back: the value always mirrors the partition. After a user change, the component also
   * takes ownership of the value instance, even when the file list is unchanged (e.g. only
   * rejected files were added): a later external write of the previous instance (e.g. a Reactive
   * Forms `reset()` restoring its default `[]`) is then a real change of the model, which replaces
   * the candidates and clears the rejections.
   *
   * Called by an effect, for constraint changes and external value writes, and synchronously by
   * user changes, so that `rejected` and `touch` handlers already read the updated value.
   */
  private syncValue(): void {
    const next = this.partition().value;
    const value = this.value();
    const owned = value === this.selfWrittenValue;
    if (!_sameFileList(next, _fileList(value)) || (!owned && !this.candidates().external)) {
      untracked(() => this.selfSetValue(next));
    }
  }

  /**
   * Files chosen by the user, unique, in selection order. An external value write resets them
   * to that value; the component's own writes keep them.
   */
  private candidates = linkedSignal<readonly File[], _Candidates>({
    source: this.value,
    computation: (value, previous) =>
      previous && value === this.selfWrittenValue
        ? previous.value
        : { files: _uniqueFiles(_fileList(value)), external: true },
  });

  private effectiveMaxFiles = computed(() => {
    const maxLength = this.maxLength();
    if (maxLength === undefined) {
      return this.multiple() ? undefined : 1;
    }
    const safeMaxLength = Math.max(0, maxLength);
    return this.multiple() ? safeMaxLength : safeMaxLength === 0 ? 0 : 1;
  });

  /** Value and rejections: a pure function of the candidates and the current constraints. */
  protected partition = computed(() =>
    _partitionFiles(this.candidates().files, {
      accept: this.accept(),
      maxFileSize: this.maxFileSize(),
      maxFiles: this.effectiveMaxFiles(),
    }),
  );

  protected interactive = computed(() => !this.disabled() && !this.readonly());

  protected maxFilesReached = computed(() => {
    const maxFiles = this.effectiveMaxFiles();
    return this.multiple()
      ? maxFiles !== undefined && this.partition().value.length >= maxFiles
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

  /** Errors coming from the form. Errors without message can't be displayed and are skipped. */
  protected errorMessages = computed(() =>
    this.errors()
      .map(({ message }) => message)
      .filter((message): message is string => !!message),
  );

  protected describedBy = computed(() => {
    const ids = this.required() ? [this.requiredId, this.hintId] : [this.hintId];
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

  /**
   * `true` from a removal or dismissal until the zone is focused. Chrome fires a `focusout`
   * without `relatedTarget` when the focused button leaves the DOM: it must not mark the field
   * as touched, since focus stays in the component.
   */
  private focusMoving = false;

  /** Partition announced last; `undefined` until the first render. */
  private announcedPartition?: _FilePartition;

  /** Candidates of the partition announced last, to detect external resets. */
  private announcedCandidates?: _Candidates;

  constructor() {
    // Write-back after constraint changes and external value writes. User changes write the value
    // synchronously (see `syncValue`): this effect then has nothing left to do.
    effect(() => this.syncValue());

    // Announces the difference with the previous partition, except on the first render and
    // after an external value write.
    effect(() => {
      const partition = this.partition();
      const candidates = this.candidates();
      const previous = this.announcedPartition;
      const silent = !previous || (candidates !== this.announcedCandidates && candidates.external);
      this.announcedPartition = partition;
      this.announcedCandidates = candidates;
      if (silent) {
        return;
      }
      const diff = _diffPartitions(previous, partition);
      if (!_isEmptyDiff(diff)) {
        // LiveAnnouncer replaces the pending message: announce the whole change in one call.
        untracked(() => this.announcer.announce(this.announcement(diff), 'polite'));
      }
    });
  }

  protected rejectionError(reason: DcFileUploadRejectionReason): string {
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

  /** App-managed status of a value file, displayed as is. */
  protected statusOf(file: File): DcFileUploadStatus | undefined {
    return this.fileStatusMap()?.get(file);
  }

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
    if (this.pickerOpen || this.focusMoving) {
      return;
    }
    // Only field controls mark the field as touched: the zone is focused by the component itself
    // (or by a click on its background), and the uploaded list is not part of the value.
    const target = event.target as HTMLElement;
    if (target === this.zone().nativeElement || target.closest('.dc-file-upload__uploaded')) {
      return;
    }
    const next = event.relatedTarget as Node | null;
    if (!next || !this.hostElement.contains(next)) {
      this.touch.emit();
    }
  }

  /** Adds files from the picker, a drop or a paste to the candidates. */
  protected addFiles(incoming: readonly File[]): void {
    if (!this.canAddFiles() || incoming.length === 0) {
      return;
    }

    const files = this.multiple()
      ? _uniqueFiles([...this.candidates().files, ...incoming])
      : _replaceCandidates(this.partition().value, incoming, {
          accept: this.accept(),
          maxFileSize: this.maxFileSize(),
        });
    this.candidates.set({ files, external: false });
    this.syncValue();

    const rejections = this.partition().rejections.filter(({ file }) => incoming.includes(file));
    if (rejections.length) {
      this.rejected.emit(rejections);
    }

    this.touch.emit();
  }

  /** Removes a value file and focuses the zone after rendering. */
  protected removeFile(file: File): void {
    if (this.removeCandidate(file)) {
      this.touch.emit();
    }
  }

  /** Dismisses a rejection and focuses the zone after rendering. */
  protected removeRejection({ file }: DcFileUploadRejection): void {
    this.removeCandidate(file);
  }

  /** Dismisses an uploaded file, announces it and focuses the zone after rendering. */
  protected dismissUploaded(item: DcFileUploadFileInfo): void {
    if (this.disabled()) {
      return;
    }
    this.uploaded.update((list) => list.filter((other) => other !== item));
    this.announcer.announce(this.intl().fileDismissed(item.name), 'polite');
    this.focusZone();
  }

  private removeCandidate(file: File): boolean {
    if (!this.interactive()) {
      return false;
    }
    const { files } = this.candidates();
    this.candidates.set({ files: files.filter((other) => other !== file), external: false });
    this.syncValue();
    this.focusZone();
    return true;
  }

  /** Single announcement message for a partition change. */
  private announcement({ removed, excluded, added, rejected }: _PartitionDiff): string {
    const intl = this.intl();
    return [
      ...removed.map(({ name }) => intl.fileRemoved(name)),
      ...excluded.map(({ file, reason }) =>
        intl.fileExcluded(file.name, this.rejectionError(reason)),
      ),
      ...(added.length ? [intl.filesAdded(added.length)] : []),
      ...rejected.map(({ file, reason }) =>
        intl.fileRejected(file.name, this.rejectionError(reason)),
      ),
    ].join('. ');
  }

  /**
   * Single focus rule: when the focused control is about to disappear (its list item is
   * removed or moved), focus goes to the zone after rendering, so it never ends on `<body>`.
   * The zone is always rendered and focusable (`tabindex="-1"`), whatever the limit or state.
   */
  private focusZone(): void {
    this.focusMoving = true;
    afterNextRender(
      () => {
        this.focusMoving = false;
        this.zone().nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  private formatSize(bytes: number): string {
    // THIS IS TRICKY: in case `localeId` is an instance of `DcLocaleId` class, we need to explicitly call `.toString()`
    // to expose the `DcLocaleId.value()` signal as a dependency of this `computed` signal.
    return dcFileFormatSize(bytes, this.localeId.toString());
  }
}
