# ../file-upload

File picker with drag and drop and per-file status display.

The component is **dumb by design**: its value is a plain `File[]` and it never performs HTTP calls.
The app uploads the files (typically on submit) and may push progress/errors back through `[fileStatus]`.

## Scope and recommended flow

The field selects **files to send**, like a native `<input type="file">`: it can't be prefilled with
server-side files (they are not `File` objects). Display already uploaded files in a separate list.

1. The user selects files: they wait in the field.
2. On submit, the app uploads them and pushes their status through `[fileStatus]`.
3. Uploaded files leave the field for the app's list; failed files stay in the field for a retry.
4. Once the field is empty, reset it so it is neither touched nor invalid, which also clears rejections:
   `form.files().reset([])` (Signal Forms), `control.reset([])` (ReactiveForms).

Without a form (e.g. an import zone processing files as soon as they are dropped), bind `[(value)]`
or listen to `(valueChange)`.

## Contents

| Export                                         | Kind                       | Role                                                                                         |
| ---------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------- |
| `DcFileUpload`                                 | component `dc-file-upload` | `FormValueControl<File[]>`: Signal Forms (`[formField]`) and ReactiveForms (`[formControl]`) |
| `dcValidateFileUpload`                         | Signal Forms rule          | Field invalid while a file doesn't match `accept` / `maxFileSize` (`dcFileUpload` kind)      |
| `dcFileUploadValidator`                        | ReactiveForms validator    | Same, plus `maxFiles`, with fixed constraints (`dcFileUpload` error key)                     |
| `dcFileUploadViolations`                       | function                   | Lists every violation with the offending files, without any form                             |
| `DcFileUploadStatus`, `DcFileUploadRejection`… | types                      | File status pushed by the app, files refused at selection, constraints                       |

Generic file building blocks (`DcFileDrop`, `dcFileMatchesAccept`, `dcFileFormatAccept`, `dcFileFormatSize`)
live in `../file`.

## Usage (Signal Forms)

```ts
readonly model = signal({ files: [] as File[] });
readonly uploadForm = form(this.model, (path) => {
  required(path.files); // flags the field as required (asterisk)...
  minLength(path.files, 1, { message: 'Add at least one file' }); // ...minLength carries the error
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
  [fileStatus]="status()"
/>
```

> Signal Forms' `required()` does not consider `[]` as empty (only `null`, `undefined`, `''`, `false`).
> Use `minLength(path, 1)` for the actual error.

## Upload progress with HttpClient

Since Angular 21, `provideHttpClient()` uses the fetch backend, which **cannot report upload progress**
(`reportUploadProgress: true` throws NG02824; `reportProgress: true` only reports download progress).

- Real progress: add `withXhr()`, ideally scoped to the routes that upload (`providers: [provideHttpClient(withXhr())]`),
  then map `HttpEventType.UploadProgress` events to `{ progress }`.
- Staying on fetch: push `{ uploading: true }` to get an indeterminate bar, then `{ done: true }` or `{ error }`.

```ts
this.http
  .post('/api/files', formData, { reportUploadProgress: true, observe: 'events' })
  .subscribe({
    next: (event) => {
      if (event.type === HttpEventType.UploadProgress && event.total) {
        this.setStatus(file, { progress: Math.round((100 * event.loaded) / event.total) });
      } else if (event.type === HttpEventType.Response) {
        this.setStatus(file, { done: true });
      }
    },
    error: () => this.setStatus(file, { error: 'Upload failed' }),
  });
```

### Locking the field during upload

Make the field `readonly` while uploading: the drop hint, browse and remove buttons are hidden,
the file list and statuses stay visible (prefer it over `disabled`, which greys everything out).
A selection summary replaces the drop hint, even without constraints: "No files selected",
"1 file selected" or "N files selected". Translate it through the `filesSelectedHint` signal of
`DC_FILE_UPLOAD_INTL`. Constraint hints remain visible alongside the summary.

- Signal Forms: `readonly(path.files, () => this.uploading())` in the schema.
- ReactiveForms: `[readonly]="uploading()"` binding (ReactiveForms has no readonly state).

As a safety net, the component never lets the user remove a file being uploaded (`uploading` or
`progress`) or uploaded (`done`): removing it from the field would not delete it on the server.
Files with an `error` stay removable.

### Changing constraints

`accept`, `maxFileSize`, `maxLength` and `multiple` may change at any time (e.g. depending on another
field). Files already in the value are never removed or trimmed, but:

- rejected files show their reason against the current constraints, and get an include button as soon
  as they fit;
- selected files that no longer match `accept` or `maxFileSize` are flagged with an error, unless
  they are being uploaded or uploaded (the constraint error replaces an upload error, as a retry
  would fail anyway).

The component can't make its form invalid: add the matching rule to the schema, with the same values
as the inputs (as functions when they change).

```ts
readonly uploadForm = form(this.model, (path) => {
  dcValidateFileUpload(path.files, {
    accept: () => this.accept(),
    maxFileSize: () => this.maxFileSize(),
    message: 'Some files no longer match the accepted formats or size',
  });
  maxLength(path.files, () => this.maxFiles());
});
```

With ReactiveForms, `dcFileUploadValidator()` takes fixed constraints: replace it (`setValidators()`)
and call `updateValueAndValidity()` when they change.

## Inputs / outputs

| Name                                                               | Type                                    | Default | Notes                                                                    |
| ------------------------------------------------------------------ | --------------------------------------- | ------- | ------------------------------------------------------------------------ |
| `value`                                                            | `model<File[]>`                         | `[]`    | Bound by the form directive                                              |
| `label`                                                            | `string`                                | –       | Visible label, labels the group and the list                             |
| `multiple`                                                         | `boolean`                               | `true`  | Single mode: a new file replaces the current one                         |
| `accept`                                                           | `string`                                | `''`    | Native `accept` syntax, also enforced on drop/paste                      |
| `acceptLabel`                                                      | `string`                                | –       | Readable formats for the hint (e.g. `Images, PDF`), defaults to `accept` |
| `maxFileSize`                                                      | `number` (bytes)                        | –       |                                                                          |
| `maxLength`                                                        | `number`                                | –       | Maximum number of files, set by the `maxLength` rule of Signal Forms     |
| `fileStatus`                                                       | `ReadonlyMap<File, DcFileUploadStatus>` | –       | `{ progress?, uploading?, error?, done? }`, display only                 |
| `disabled`, `readonly`, `required`, `invalid`, `touched`, `errors` |                                         |         | `FormUiControl` contract, set by the form                                |
| `rejected`                                                         | output `DcFileUploadRejection[]`        |         | Files refused at selection: they never enter the value                   |
| `touch`                                                            | output `void`                           |         | Emitted on selection, removal and focus leaving the component            |

With ReactiveForms, bind `[maxLength]` directly (add `Validators.maxLength()` to get the error in the form).

Without a limit, multiple mode accepts any number of files and single mode accepts one.
`maxLength="0"` blocks additions in both modes; negative values are treated as zero.
In single mode, any positive limit allows one file, and a new selection replaces the current file.

When the limit is reached, browse, drop and paste are blocked, the drop hint is hidden,
and the constraint hint shows "File limit reached". Existing files remain removable
(unless disabled, readonly or uploading); once removal frees a place, browse is re-enabled.

Focus never ends on `<body>`: when removing, dismissing or including a file makes the focused
button disappear, focus moves to the zone (`tabindex="-1"`) after the next render.

Form errors are displayed once the field is touched (errors without `message` are skipped).
Selection rejections are listed with the files until they are dismissed, the next selection or an
external value change. A rejected file gets an include button once it fits the current constraints: a slot is free (in
single mode, once the selected file is removed) and it matches the current `accept` and
`maxFileSize`. It then joins the selection. Each selection's additions and rejections
(file name and reason) are announced together through `LiveAnnouncer`; the form-error live region
remains separate.

## Styling

Tokens with Material 3 fallbacks: `--dc-file-upload-gap`, `-zone-padding`, `-zone-radius`, `-zone-border-color`,
`-zone-background`, `-zone-dragging-border-color`, `-zone-dragging-background`, `-error-color`, `-success-color`,
`-text-color`, `-muted-color`, `-thumb-size`.

The "or drag and drop" hint is shown only with `@media (hover: hover) and (pointer: fine)`:
touch-only devices get the browse button alone (pure CSS, SSR-safe).

## Dependencies

`@angular/core`, `@angular/forms` (types + `dcFileUploadValidator`), `@angular/cdk` (`LiveAnnouncer`, `_IdGenerator`),
`@angular/material` (button, icon, progress-bar), `../file`, `../icon`.
