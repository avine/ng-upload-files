import { LiveAnnouncer } from '@angular/cdk/a11y';
import { JsonPipe } from '@angular/common';
import { Component, inject, signal, ViewEncapsulation } from '@angular/core';
import { disabled, form, FormField, maxLength, readonly } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { DcDemoModule, dcDemoProp } from 'ng-deco';
import {
  DcFileUpload,
  type DcFileUploadStatus,
  type DcFileUploadStatusMap,
  type DcFileUploadUploadedFile,
  dcValidateFileUpload,
  dcValidateFileUploadRequired,
} from 'ng-deco';
import { DC_FILE_UPLOAD_INTL } from 'ng-deco';

@Component({
  selector: 'app-file-upload',
  imports: [FormField, MatButton, DcDemoModule, DcFileUpload, JsonPipe],
  templateUrl: './file-upload.html',
  encapsulation: ViewEncapsulation.None,
})
export default class FileUpload {
  private announcer = inject(LiveAnnouncer);

  private intl = inject(DC_FILE_UPLOAD_INTL);

  state = {
    label: dcDemoProp([undefined, 'Attachments', 'Documents']),
    accept: dcDemoProp([
      '',
      'image/*,.pdf',
      'image/jpeg,image/png,image/gif',
      'application/pdf',
      '.doc,.docx,.xls,.xlsx',
    ]),
    multiple: dcDemoProp([false, true]),
    maxFileSize: dcDemoProp([undefined, 5_000, 500_000, 10_000_000, 500_000_000, 1_000_000_000]),
    maxFiles: dcDemoProp([undefined, 0, 1, 2, 3]),
    disabled: dcDemoProp([false, true]),
    readonly: dcDemoProp([false, true]),
    simulateErrors: dcDemoProp([false, true]),
    // false = fetch backend behaviour: indeterminate bar, no percentage.
    knownProgress: dcDemoProp([false, true]),
  };

  status = signal<DcFileUploadStatusMap>(new Map());

  uploading = signal(false);

  /**
   * Files uploaded by the previous submits, shown by the component until the user dismisses them.
   * In a real app, built from the API response.
   */
  uploadedFiles = signal<DcFileUploadUploadedFile[]>([]);

  model = signal<{ files: File[] }>({ files: [] });

  demoForm = form(this.model, (path) => {
    // Required marker and error: Signal Forms' required() alone doesn't treat [] as empty.
    dcValidateFileUploadRequired(path.files, { message: 'Add at least one file' });
    // maxFiles, disabled and readonly come from the schema: the component reads them from the field.
    maxLength(path.files, () => this.state.maxFiles());
    // Useless here, kept to show how to use it: the component is always rendered and corrects
    // the value itself when accept or maxFileSize change, so this rule never reports an error.
    // It is needed when the form can be validated without the rendered component: multi-step
    // forms, hidden tabs (@if), @defer blocks, model written elsewhere.
    dcValidateFileUpload(path.files, {
      accept: () => this.state.accept(),
      maxFileSize: () => this.state.maxFileSize(),
      message: 'Some files do not match the accepted formats or size',
    });
    disabled(path.files, { when: () => this.state.disabled() });
    // The field is locked while uploading: files and statuses stay visible, actions are hidden.
    readonly(path.files, { when: () => this.state.readonly() || this.uploading() });
  });

  protected fileNames() {
    return this.model().files.map((file) => file.name);
  }

  /**
   * Fake upload. In a real app, use HttpClient with `reportUploadProgress: true` and
   * `observe: 'events'`, with `provideHttpClient(withXhr())`: the default fetch backend
   * can't report upload progress.
   */
  protected upload(): void {
    const files = this.model().files;
    if (!files.length || this.uploading()) {
      return;
    }
    this.uploading.set(true);
    let pending = files.length;

    files.forEach((file, index) => {
      let progress = 0;
      const timer = setInterval(() => {
        progress = Math.min(100, progress + 10 + Math.random() * 20);
        const failed = this.state.simulateErrors() && index === 0 && progress > 50;
        const next: DcFileUploadStatus = failed
          ? { state: 'error', message: 'Upload failed (simulated)' }
          : progress === 100
            ? { state: 'done' }
            : this.state.knownProgress()
              ? { state: 'uploading', progress }
              : { state: 'uploading' };

        this.status.update((map) => new Map(map).set(file, next));

        if (failed || progress === 100) {
          clearInterval(timer);
          if (--pending === 0) {
            this.completeUpload();
          }
        }
      }, 300);
    });
  }

  /**
   * Recommended flow, once every upload is over: uploaded files leave the field and are appended
   * to the component's `uploaded` list (not replacing it: files not dismissed yet stay listed),
   * failed files stay in the field for a retry, and the field is reset so it is neither touched
   * nor invalid. The app announces the result: the component doesn't announce external
   * value writes.
   */
  private completeUpload(): void {
    const status = this.status();
    const files = this.model().files;
    const uploaded = files.filter((file) => status.get(file)?.state === 'done');
    const failed = files.filter((file) => !uploaded.includes(file));

    this.uploadedFiles.update((list) => [
      ...list,
      ...uploaded.map(({ name, size }) => ({ name, size })),
    ]);
    this.status.set(new Map(failed.map((file) => [file, status.get(file)!])));
    if (failed.length) {
      this.model.update((model) => ({ ...model, files: failed }));
    } else {
      this.demoForm.files().reset([]);
    }
    this.uploading.set(false);
    this.announcer.announce(this.intl().uploadSummary(uploaded.length, failed.length), 'polite');
  }
}
