import { HttpEventType, type HttpEvent } from '@angular/common/http';
import { catchError, filter, map, of, type OperatorFunction } from 'rxjs';
import type { DcFileUpload } from './file-upload'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { DcFileUploadStatus } from './file-upload-types';

/** Status of an HttpClient event, or `undefined` for events with no effect on the status. */
const _statusOfEvent = (event: HttpEvent<unknown>): DcFileUploadStatus | undefined => {
  switch (event.type) {
    case HttpEventType.Sent: {
      return { state: 'uploading' };
    }
    case HttpEventType.UploadProgress: {
      return event.total
        ? {
            state: 'uploading',
            progress: Math.min(100, Math.round((100 * event.loaded) / event.total)),
          }
        : { state: 'uploading' };
    }
    case HttpEventType.Response: {
      return { state: 'done' };
    }
    default: {
      return undefined;
    }
  }
};

/**
 * RxJS operator turning the events of an HttpClient upload into the statuses displayed by the
 * file picker, for one file.
 *
 * Emits `{ state: 'uploading' }` once the request is sent, `{ state: 'uploading', progress }` on
 * upload progress (indeterminate when the total size is unknown), then `{ state: 'done' }` on the
 * response. An error emits `{ state: 'error', message }` and completes instead of erroring, so
 * a failed upload does not interrupt the others when merged. Other events (response headers,
 * download progress) are ignored. The progress can reach 100 before the response arrives.
 *
 * Request the events with `observe: 'events'` and `reportUploadProgress: true`, and provide
 * `provideHttpClient(withXhr())`: the default fetch backend can't report upload progress.
 *
 * @param options `errorMessage` builds the app-translated message from the error, usually an
 * `HttpErrorResponse` (`status` 0 when the server is unreachable).
 * @returns An operator from HttpClient events to file-upload statuses.
 *
 * @example
 * ```ts
 * import { HttpClient } from '@angular/common/http';
 * import { dcMapToFileUploadStatus } from '@jcdfr/ng-deco/file-upload';
 *
 * const body = new FormData();
 * body.append('file', file);
 * this.http
 *   .post('/api/files', body, { observe: 'events', reportUploadProgress: true })
 *   .pipe(dcMapToFileUploadStatus({ errorMessage: () => 'Upload failed' }))
 *   .subscribe((status) => this.statusMap.update((map) => new Map(map).set(file, status)));
 * ```
 *
 * @see {@link DcFileUploadStatus}
 * @see {@link DcFileUpload.fileStatusMap}
 */
export const dcMapToFileUploadStatus = <T>(options: {
  errorMessage: (error: unknown) => string;
}): OperatorFunction<HttpEvent<T>, DcFileUploadStatus> => {
  return (source) =>
    source.pipe(
      map(_statusOfEvent),
      filter((status) => status !== undefined),
      catchError((error: unknown) =>
        of<DcFileUploadStatus>({ state: 'error', message: options.errorMessage(error) }),
      ),
    );
};
