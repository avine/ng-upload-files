# @jcdfr/ng-deco/file-upload

File picker with drag and drop and per-file status display.

The component is **dumb by design**: its value is a plain `File[]` and it never performs HTTP calls.
The app uploads the files (typically on submit) and may push progress/errors back through `[fileStatusMap]`.

```ts
import { DcFileUpload } from '@jcdfr/ng-deco/file-upload';
```

## Scope and recommended flow

The field holds **files waiting to be sent**, like a native `<input type="file">`: it can't be
prefilled with server-side files (they are not `File` objects). Display already uploaded files in a
separate list.

1. The user selects files: they wait in the field.
2. On submit, the app makes the field `readonly` (and locks the form), uploads the files and pushes
   their status through `[fileStatusMap]`.
3. Once every upload is over, uploaded files leave the field for the app's own list (e.g. a table
   reflecting the server); failed files stay in the field for a retry. The app announces the result
   (WCAG 4.1.3) with its own mechanism (`LiveAnnouncer`, snack bar…): the component doesn't announce
   external value writes. The `uploadSummary` formatter of `DC_FILE_UPLOAD_INTL` provides the
   translated message, e.g. "2 files uploaded, 1 failed".
4. Once every file is uploaded, the app empties and resets the field, so it is neither touched nor
   invalid, which also clears the rejections:
   - Signal Forms: `form.files().reset([])`. The `[]` argument is required: `reset()` without
     argument only resets the touched and dirty states, and keeps the uploaded files in the field.
   - Reactive Forms: `control.reset()`, which restores the default value (`[]` for a nonnullable
     control, `null` for a nullable one, treated as an empty list).

> **Usage contract**: the app locks the field while uploading and empties it after success.
> The component does not protect files being uploaded or uploaded by itself: `fileStatusMap` is
> display only.

Without a form (e.g. an import zone processing files as soon as they are dropped), bind `[(value)]`
or listen to `(valueChange)`.

## Contents

| Export                                         | Kind                       | Role                                                                                          |
| ---------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| `DcFileUpload`                                 | component `dc-file-upload` | `FormValueControl<File[]>`: Signal Forms (`[formField]`) and Reactive Forms (`[formControl]`) |
| `DcFileUploadItem`                             | component                  | A file's name, size and status, with an optional remove or dismiss button (`action`)          |
| `dcValidateFileUploadRequired`                 | Signal Forms rule          | Required marker and `required` error for an empty list (`[]`)                                 |
| `dcValidateFileUpload`                         | Signal Forms rule          | Optional: field invalid while a file doesn't match `accept` / `maxFileSize` (`dcFileUpload`)  |
| `dcFileUploadValidator`                        | Reactive Forms validator   | Same, plus `maxFiles`, with fixed constraints (`dcFileUpload` error key)                      |
| `dcMapToFileUploadStatus`                      | RxJS operator              | Turns the events of an HttpClient upload into `DcFileUploadStatus` values                     |
| `dcFileUploadViolations`                       | function                   | Lists every violation with the offending files, without any form                              |
| `DcFileUploadStatus`, `DcFileUploadRejection`… | types                      | File status pushed by the app, files kept out of the value, constraints                       |

Generic file building blocks (`DcFileDrop`, `dcFileMatchesAccept`, `dcFileFormatAccept`, `dcFileFormatSize`)
live in `@jcdfr/ng-deco/file`.

## Usage (Signal Forms)

```ts
import { form, maxLength } from '@angular/forms/signals';
import {
  dcValidateFileUploadRequired,
  type DcFileUploadStatusMap,
} from '@jcdfr/ng-deco/file-upload';

readonly model = signal({ files: [] as File[] });
readonly uploadForm = form(this.model, (path) => {
  dcValidateFileUploadRequired(path.files, { message: 'Add at least one file' });
  maxLength(path.files, 3); // maximum number of files, read by the component
});
readonly status = signal<DcFileUploadStatusMap>(new Map());
```

```html
<dc-file-upload
  label="Attachments"
  accept="image/*,.pdf"
  [maxFileSize]="5_000_000"
  [formField]="uploadForm.files"
  [fileStatusMap]="status()"
/>
```

> Signal Forms' `required()` does not consider `[]` as empty (only `null`, `undefined`, `''`, `false`,
> `NaN`): alone, it shows the required marker but never reports an error.
> `dcValidateFileUploadRequired()` adds the marker and a `required` error for an empty list
> (`message` and `when` options). Reactive Forms doesn't need it: `Validators.required` treats `[]`
> as empty.

## Selection model

The displayed lists are a **pure function of two inputs**: the files chosen by the user (the
_candidates_) and the current constraints (`accept`, `maxFileSize`, `maxLength`, `multiple`).
Whenever one of them changes, the value, the rejections and every item message are re-evaluated.

- **Candidates** are unique (same name, size and `lastModified` = same file), in selection order.
  - Multiple mode: a new selection, drop or paste is appended. A file already listed (in the value
    or in the rejections) is ignored as a duplicate: nothing changes and nothing is announced.
  - Single mode: a new selection replaces the candidates. If no incoming file matches `accept` and
    `maxFileSize`, the current file stays. Selecting the current file again keeps its instance (and
    its status).
  - Removing a file or dismissing a rejection removes it from the candidates.
- **Partition**: candidates are walked in order. A file violating `accept` or `maxFileSize` is
  rejected with that reason. Otherwise it enters the value while there is a free slot, else it is
  rejected with "limit reached".
- **Limit**: `maxLength` from Signal Forms (or the `[maxLength]` input). Multiple mode uses it as is;
  single mode keeps at most one file but honors `0` ("no file allowed", e.g. an exhausted quota).
  Negative values are treated as `0`. Without a limit, multiple mode is unlimited and single mode
  allows one file.
- The component writes the value whenever the partition changes.

Consequences:

- **The value follows the constraints**: changing `accept`, `maxFileSize`, `maxLength` or `multiple`
  can change the value, and the field may become dirty.
- Lowering `maxLength` (or switching to single mode) moves the extra files to the rejections; raising
  it brings them back.
- Removing a value file lets the next valid candidate in automatically.
- An **external write** (`reset`, `setValue`, model update) replaces the candidates with that value.
  If it violates the constraints, the component corrects it (duplicates and offending files are
  moved out). After a user change, the component always writes the value, even when it only
  added rejections: a later write of a previous instance, such as `control.reset()` restoring the
  default `[]`, is still seen and clears the rejections.
- The `(rejected)` output only emits the files refused by a user selection (picker, drop, paste),
  not those moved out by a constraint change. It is emitted once the value is updated: a handler
  reading the value gets the files accepted from the same selection.

When the limit is reached, browse, drop and paste are blocked, the drop hint is hidden and the
constraint hint shows "File limit reached". The browse button stays focusable (`aria-disabled`)
so keyboard users still reach it and hear that hint; it is only natively disabled, out of the tab
order, when the field is disabled. Files remain removable unless the field is disabled or readonly.

### Validators

While the component is rendered, its value never violates `accept`, `maxFileSize` or the limit:
**`dcValidateFileUpload()` is not needed** in the usual case, where the field is always on screen
(it would never report an error). Keep `maxLength()` though: it is how the component receives its
limit through `[formField]`.

The correction is made by the rendered component, after a change detection. Add the rule, with
the same values as the inputs (as functions when they change), when the form can be validated
without that correction:

- the component is not rendered: multi-step forms, hidden tabs (`@if`), `@defer` blocks, model
  restored from a draft or written elsewhere;
- the app writes the value (or changes a constraint) and submits in the same synchronous handler,
  before the component corrects it;
- the schema must be correct on its own, e.g. unit tests of the form without DOM.

```ts
import { form, maxLength } from '@angular/forms/signals';
import { dcValidateFileUpload } from '@jcdfr/ng-deco/file-upload';

// Multi-step form: the files step is not rendered when the summary step submits.
readonly wizardForm = form(this.model, (path) => {
  dcValidateFileUpload(path.files, {
    accept: () => this.accept(),
    maxFileSize: () => this.maxFileSize(),
    message: 'Some files do not match the accepted formats or size',
  });
  maxLength(path.files, () => this.maxFiles());
});
```

With Reactive Forms, `dcFileUploadValidator()` takes fixed constraints (including `maxFiles`):
replace it (`setValidators()`) and call `updateValueAndValidity()` when they change. Its error
details are typed `DcFileUploadViolations`, also returned by `dcFileUploadViolations()`:

```ts
import type { DcFileUploadViolations } from '@jcdfr/ng-deco/file-upload';

const violations: DcFileUploadViolations | undefined = control.errors?.['dcFileUpload'];
```

## Upload progress with HttpClient

Since Angular 21, `provideHttpClient()` uses the fetch backend, which **cannot report upload progress**
(`reportUploadProgress: true` throws NG02824; `reportProgress: true` only reports download progress).

- Real progress: add `withXhr()`, ideally scoped to the routes that upload (`providers: [provideHttpClient(withXhr())]`).
- Staying on fetch: push `{ state: 'uploading' }` to get an indeterminate bar, then `{ state: 'done' }` or
  `{ state: 'error', message }`.

`dcMapToFileUploadStatus()` turns the events of one upload into statuses:

| HttpClient event | Status                                                             |
| ---------------- | ------------------------------------------------------------------ |
| `Sent`           | `{ state: 'uploading' }` (indeterminate)                           |
| `UploadProgress` | `{ state: 'uploading', progress }` (indeterminate without total)   |
| `Response`       | `{ state: 'done' }`                                                |
| error            | `{ state: 'error', message: errorMessage(error) }`, then completes |
| other events     | ignored                                                            |

An error completes the stream instead of erroring, so a failed upload does not interrupt the others
when uploads are merged. The transport, the upload strategy (parallel, sequential, retries) and what
happens once every upload is over stay in the app.

```ts
import { HttpErrorResponse } from '@angular/common/http';
import { dcMapToFileUploadStatus } from '@jcdfr/ng-deco/file-upload';

const body = new FormData();
body.append('file', file);
this.http
  .post('/api/files', body, { observe: 'events', reportUploadProgress: true })
  .pipe(
    dcMapToFileUploadStatus({
      errorMessage: (error) =>
        error instanceof HttpErrorResponse && error.status === 0
          ? 'Server unreachable'
          : 'Upload failed',
    }),
  )
  .subscribe((status) => this.statusMap.update((map) => new Map(map).set(file, status)));
```

### Locking the field during upload

Make the field `readonly` while uploading: the drop hint, browse and remove buttons are hidden,
the file list and statuses stay visible (prefer it over `disabled`, which greys everything out).
A selection summary replaces the drop hint, even without constraints: "No files selected",
"1 file selected" or "N files selected". Translate it through the `filesSelectedHint` signal of
`DC_FILE_UPLOAD_INTL`. Constraint hints remain visible alongside the summary.

- Signal Forms: `readonly(path.files, { when: () => this.uploading() })` in the schema.
- Reactive Forms: `[readonly]="uploading()"` binding (Reactive Forms has no readonly state).

This is part of the usage contract: the component lets the user remove any file while the field is
interactive, whatever its status.

## Inputs / outputs

| Name                                                               | Type                                    | Default | Notes                                                                    |
| ------------------------------------------------------------------ | --------------------------------------- | ------- | ------------------------------------------------------------------------ |
| `value`                                                            | `model<File[]>`                         | `[]`    | Bound by the form directive; corrected to match the constraints          |
| `label`                                                            | `string`                                | –       | Visible label, labels the group and the list                             |
| `multiple`                                                         | `boolean`                               | `true`  | Single mode: a new file replaces the current one                         |
| `accept`                                                           | `string`                                | `''`    | Native `accept` syntax, also enforced on drop/paste                      |
| `acceptLabel`                                                      | `string`                                | –       | Readable formats for the hint (e.g. `Images, PDF`), defaults to `accept` |
| `maxFileSize`                                                      | `number` (bytes)                        | –       | Inclusive                                                                |
| `maxLength`                                                        | `number`                                | –       | Maximum number of files, set by the `maxLength` rule of Signal Forms     |
| `fileStatusMap`                                                    | `ReadonlyMap<File, DcFileUploadStatus>` | –       | `uploading` (+ `progress?`), `done`, `error` (+ `message`), display only |
| `disabled`, `readonly`, `required`, `invalid`, `touched`, `errors` |                                         |         | `FormUiControl` contract, set by the form                                |
| `rejected`                                                         | output `DcFileUploadRejection[]`        |         | Files refused by a user selection                                        |
| `touch`                                                            | output `void`                           |         | Emitted on selection, removal and focus leaving a field control          |

With Reactive Forms, bind `[maxLength]` directly (add `Validators.maxLength()` to get the error in the form).

## Accessibility

- **Announcements**: after each new partition, the difference with the previous one is announced
  in a single `LiveAnnouncer` message, e.g. "2 files added. c.txt rejected: limit of 3 files
  reached." or "b.pdf removed: file format not accepted.". Nothing is announced on the first render
  nor after an external write (the app announces the upload result in its own context). The
  form-error live region remains separate.
- **Focus** never ends on `<body>`: when removing or dismissing a file makes the focused button
  disappear, focus moves to the zone (`tabindex="-1"`) after the next render. The zone shows a
  focus ring on `:focus-visible` only. Opening the native file dialog does not mark the field as
  touched.
- **Touched**: focus leaving the component marks the field as touched only when it leaves from a
  field control (browse button, selected or rejected file). Leaving from the zone or from the
  uploaded list doesn't: dismissing uploaded files after a successful upload never brings back
  a `required` error.
- **Description**: the browse button, which stands for the hidden native input, is described by
  the constraint hints and, once displayed, the form errors, like the zone. Focusing it announces
  them, and not only when the error first appears in the live region.
- **Required**: the visible `*` marker is `aria-hidden`, out of the accessible name of the group
  and list. A visually hidden text (`required` in `DC_FILE_UPLOAD_INTL`, e.g. "Required") follows
  the label in reading order and starts the description of the zone and browse button instead.
- Form errors are displayed once the field is touched (errors without `message` are skipped).

## Styling

The "or drag and drop" hint is shown only with `@media (hover: hover) and (pointer: fine)`:
touch-only devices get the browse button alone (pure CSS, SSR-safe).

## Dependencies

`@angular/core`, `@angular/forms` (types + `dcFileUploadValidator`), `@angular/cdk` (`LiveAnnouncer`, `_IdGenerator`),
`@angular/material` (button, icon, progress-bar), `@jcdfr/ng-deco/avatar`, `@jcdfr/ng-deco/file`, `@jcdfr/ng-deco/icon`,
`@jcdfr/ng-deco/intl`, `@jcdfr/ng-deco/tile`.
