import { LiveAnnouncer } from '@angular/cdk/a11y';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, DestroyRef, inject, signal, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, maxLength, readonly } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { ignoreElements, lastValueFrom, merge, tap } from 'rxjs';
import {
  DC_FILE_UPLOAD_INTL,
  DcFileUpload,
  DcFileUploadItem,
  type DcFileUploadStatus,
  type DcFileUploadStatusMap,
  type DcFileUploadUploadedFile,
  DcTileModule,
  dcMapToFileUploadStatus,
  dcValidateFileUploadRequired,
} from 'ng-deco';

/** Endpoint of `tools/upload-server.mjs`. */
const API_URL = 'http://localhost:3000/api/files';

/** Message of a failed upload: server message when available, otherwise the HTTP status. */
const errorMessage = (error: unknown): string => {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Upload failed';
  }
  if (error.status === 0) {
    return 'Server unreachable';
  }
  const body: unknown = error.error;
  return typeof body === 'object' && body && 'error' in body && typeof body.error === 'string'
    ? body.error
    : `Upload failed (${error.status})`;
};

/**
 * Real upload demo: each file is posted to `tools/upload-server.mjs` with HttpClient and its
 * progress is pushed through `fileStatusMap`. Requires `provideHttpClient(withXhr())` (see the
 * route) as the default fetch backend can't report upload progress.
 */
@Component({
  selector: 'app-real-upload',
  imports: [FormField, FormRoot, MatButton, DcFileUpload, DcFileUploadItem, DcTileModule],
  templateUrl: './real-upload.html',
  encapsulation: ViewEncapsulation.None,
})
export default class RealUpload {
  private http = inject(HttpClient);

  private destroyRef = inject(DestroyRef);

  private announcer = inject(LiveAnnouncer);

  private intl = inject(DC_FILE_UPLOAD_INTL);

  protected apiUrl = API_URL;

  protected statusMap = signal<DcFileUploadStatusMap>(new Map());

  /** Files uploaded by the previous submits, shown by the component until the user dismisses them. */
  protected uploaded = signal<DcFileUploadUploadedFile[]>([]);

  /** The app's own list of uploaded files, reflecting the server. */
  protected serverFiles = httpResource<{ name: string; size: number }[]>(() => API_URL, {
    defaultValue: [],
  });

  private model = signal<{ files: File[] }>({ files: [] });

  protected uploadForm = form(
    this.model,
    (path) => {
      dcValidateFileUploadRequired(path.files, { message: 'Add at least one file' });
      maxLength(path.files, 5);
      // Usage contract: the field is locked while uploading.
      readonly(path.files, { when: () => this.uploadForm().submitting() });
    },
    { submission: { action: () => this.uploadAll() } },
  );

  private async uploadAll(): Promise<undefined> {
    const files = this.model().files;
    this.statusMap.set(new Map(files.map((file) => [file, { state: 'uploading' }])));

    await lastValueFrom(
      merge(...files.map((file) => this.upload(file))).pipe(takeUntilDestroyed(this.destroyRef)),
      { defaultValue: undefined },
    );

    this.completeUpload(files);
    return undefined;
  }

  private upload(file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.post(API_URL, body, { observe: 'events', reportUploadProgress: true }).pipe(
      dcMapToFileUploadStatus({ errorMessage }),
      tap((status) => this.setStatus(file, status)),
      ignoreElements(),
    );
  }

  private setStatus(file: File, status: DcFileUploadStatus): void {
    this.statusMap.update((map) => new Map(map).set(file, status));
  }

  /**
   * Recommended flow, once every upload is over: uploaded files leave the field and are appended
   * to the component's `uploaded` list (not replacing it: files not dismissed yet stay listed),
   * failed files stay in the field for a retry, and the field is reset once empty. The server
   * list is reloaded. The app announces the result: the component doesn't announce external value
   * writes.
   */
  private completeUpload(files: readonly File[]): void {
    const statusMap = this.statusMap();
    const failed = files.filter((file) => statusMap.get(file)?.state !== 'done');
    const done = files.filter((file) => !failed.includes(file));

    this.uploaded.update((list) => [...list, ...done.map(({ name, size }) => ({ name, size }))]);

    this.statusMap.set(new Map(failed.map((file) => [file, statusMap.get(file)!])));
    if (failed.length) {
      this.model.set({ files: failed });
    } else {
      this.uploadForm.files().reset([]);
    }
    this.serverFiles.reload();
    this.announcer.announce(this.intl().uploadSummary(done.length, failed.length), 'polite');
  }
}
