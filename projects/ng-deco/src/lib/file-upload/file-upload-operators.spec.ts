import {
  HttpErrorResponse,
  HttpEventType,
  HttpResponse,
  type HttpEvent,
} from '@angular/common/http';
import { concat, lastValueFrom, of, throwError, toArray } from 'rxjs';
import { dcMapToFileUploadStatus } from './file-upload-operators';

const collect = (events: HttpEvent<unknown>[], error?: unknown) =>
  lastValueFrom(
    concat(of(...events), error === undefined ? of() : throwError(() => error)).pipe(
      dcMapToFileUploadStatus({
        errorMessage: (e) =>
          e instanceof HttpErrorResponse ? `Failed (${e.status})` : 'Unknown error',
      }),
      toArray(),
    ),
  );

describe('dcMapToFileUploadStatus', () => {
  it('maps a successful upload to uploading, progress and done statuses', async () => {
    expect(
      await collect([
        { type: HttpEventType.Sent },
        { type: HttpEventType.UploadProgress, loaded: 50, total: 200 },
        { type: HttpEventType.UploadProgress, loaded: 200, total: 200 },
        new HttpResponse({ status: 201 }),
      ]),
    ).toEqual([
      { state: 'uploading' },
      { state: 'uploading', progress: 25 },
      { state: 'uploading', progress: 100 },
      { state: 'done' },
    ]);
  });

  it('shows an indeterminate progress when the total size is unknown', async () => {
    expect(await collect([{ type: HttpEventType.UploadProgress, loaded: 50 }])).toEqual([
      { state: 'uploading' },
    ]);
  });

  it('ignores events with no effect on the status', async () => {
    expect(
      await collect([
        { type: HttpEventType.DownloadProgress, loaded: 10, total: 20 },
        { type: HttpEventType.User },
      ]),
    ).toEqual([]);
  });

  it('turns an error into an error status and completes', async () => {
    expect(
      await collect([{ type: HttpEventType.Sent }], new HttpErrorResponse({ status: 500 })),
    ).toEqual([{ state: 'uploading' }, { state: 'error', message: 'Failed (500)' }]);
  });

  it('passes any error to errorMessage', async () => {
    expect(await collect([], new Error('Interceptor failure'))).toEqual([
      { state: 'error', message: 'Unknown error' },
    ]);
  });
});
