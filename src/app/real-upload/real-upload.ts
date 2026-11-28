import { HttpClient, HttpErrorResponse, HttpEventType, httpResource } from '@angular/common/http';
import { Component, DestroyRef, inject, signal, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  form,
  FormField,
  FormRoot,
  maxLength,
  minLength,
  readonly,
  required,
} from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { catchError, concat, EMPTY, ignoreElements, lastValueFrom, merge, tap, timer } from 'rxjs';
import {
  DcFileUpload,
  DcFileUploadItem,
  type DcFileUploadStatus,
  type DcFileUploadStatusMap,
  DcTileModule,
} from 'ng-deco';

/** Endpoint of `tools/upload-server.mjs`. */
const API_URL = 'http://localhost:3000/api/files';

/** Message of a failed upload: server message when available, otherwise the HTTP status. */
const errorMessage = (error: HttpErrorResponse): string => {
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

  protected apiUrl = API_URL;

  protected statusMap = signal<DcFileUploadStatusMap>(new Map());

  /** The app's own list of uploaded files, reflecting the server. */
  protected serverFiles = httpResource<{ name: string; size: number }[]>(() => API_URL, {
    defaultValue: [],
  });

  private model = signal<{ files: File[] }>({ files: [] });

  protected uploadForm = form(
    this.model,
    (path) => {
      required(path.files);
      minLength(path.files, 1, { message: 'Add at least one file' });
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
      concat(
        merge(...files.map((file) => this.upload(file))),
        // Leave the success state visible for a moment before moving the files.
        timer(800).pipe(ignoreElements()),
      ).pipe(takeUntilDestroyed(this.destroyRef)),
      { defaultValue: undefined },
    );

    this.completeUpload(files);
    return undefined;
  }

  private upload(file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.post(API_URL, body, { observe: 'events', reportUploadProgress: true }).pipe(
      tap((event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          const progress = Math.round((100 * event.loaded) / event.total);
          this.setStatus(file, { state: 'uploading', progress });
        } else if (event.type === HttpEventType.Response) {
          this.setStatus(file, { state: 'done' });
        }
      }),
      ignoreElements(),
      catchError((error: HttpErrorResponse) => {
        this.setStatus(file, { state: 'error', message: errorMessage(error) });
        return EMPTY;
      }),
    );
  }

  private setStatus(file: File, status: DcFileUploadStatus): void {
    this.statusMap.update((map) => new Map(map).set(file, status));
  }

  /**
   * Recommended flow: uploaded files leave the field for the app's own list (reloaded from the
   * server), failed files stay in the field for a retry, and the field is reset once empty.
   */
  private completeUpload(files: readonly File[]): void {
    const statusMap = this.statusMap();
    const failed = files.filter((file) => statusMap.get(file)?.state !== 'done');

    this.statusMap.set(new Map(failed.map((file) => [file, statusMap.get(file)!])));
    if (failed.length) {
      this.model.set({ files: failed });
    } else {
      this.uploadForm.files().reset([]);
    }
    this.serverFiles.reload();
  }
}
