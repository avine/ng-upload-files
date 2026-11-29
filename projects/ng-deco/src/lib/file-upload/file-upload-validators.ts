import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  required,
  requiredError,
  validate,
  type FieldContext,
  type LogicFn,
  type PathKind,
  type SchemaPath,
  type SchemaPathRules,
} from '@angular/forms/signals';
import type { DcFileUploadConstraints } from './file-upload-types';
import type { DcFileUploadViolations } from './file-upload-types'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import { dcFileUploadViolations } from './file-upload-violations';

/** A constraint value, either fixed or read from the field context (e.g. another field or a signal). */
type DcMaybeLogic<TValue, TReturn, TPathKind extends PathKind> =
  TReturn | LogicFn<TValue, TReturn, TPathKind>;

/** Reads a fixed or computed constraint value. */
const _readLogic = <TValue, TReturn, TPathKind extends PathKind>(
  option: DcMaybeLogic<TValue, TReturn, TPathKind>,
  ctx: FieldContext<TValue, TPathKind>,
): TReturn =>
  typeof option === 'function' ? (option as LogicFn<TValue, TReturn, TPathKind>)(ctx) : option;

/**
 * Signal Forms rule making a file field required: it gets the required marker and a `required`
 * error while its list is empty.
 *
 * Signal Forms' `required()` does not treat an empty array as empty (only `null`, `undefined`,
 * `''`, `false` and `NaN`): alone, it shows the required marker but never reports an error for
 * `[]`. This rule calls `required()` for the marker and adds the missing check. Reactive Forms
 * doesn't need it: `Validators.required` already treats `[]` as empty.
 *
 * @param path Path of the `File[]` field.
 * @param options Error message, fixed or computed, and an optional `when` condition applied to
 * both the marker and the error.
 *
 * @example
 * ```ts
 * import { form } from '@angular/forms/signals';
 * import { dcValidateFileUploadRequired } from '@jcdfr/ng-deco/file-upload';
 *
 * readonly uploadForm = form(this.model, (path) => {
 *   dcValidateFileUploadRequired(path.files, { message: 'Add at least one file' });
 * });
 * ```
 */
export const dcValidateFileUploadRequired = <
  TValue extends readonly File[],
  TPathKind extends PathKind = PathKind.Root,
>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  options: {
    message?: DcMaybeLogic<TValue, string, TPathKind>;
    when?: NoInfer<LogicFn<TValue, boolean, TPathKind>>;
  } = {},
): void => {
  const { message, when } = options;
  // Required marker only: `required()` never fails on `[]`.
  required(path, when ? { when } : undefined);
  validate(path, (ctx) =>
    ctx.value().length || (when && !when(ctx))
      ? undefined
      : requiredError({ message: _readLogic(message, ctx) }),
  );
};

/**
 * Optional Signal Forms rule making the field invalid while a file does not match `accept` or
 * `maxFileSize`. Pass the same values as the component's inputs, as functions when they can
 * change.
 *
 * Not needed while the component is rendered: it corrects the value after each change of the
 * value or the constraints, so the rule would never report an error. Add it when the form can
 * be validated without that correction: the component is not rendered (multi-step forms, hidden
 * tabs, `@defer` blocks, model written elsewhere), the value or a constraint changes and the form
 * is submitted in the same synchronous handler, or the schema must be correct on its own (e.g.
 * unit tests without DOM). Use the built-in `maxLength()` rule for the file count (unlike
 * `dcFileUploadValidator()`, which also checks it, as Reactive Forms has no such rule); keep it
 * in any case, as the component reads its limit from it.
 *
 * @param path Path of the `File[]` field.
 * @param constraints File types, maximum size in bytes and error message, fixed or computed.
 *
 * @example
 * ```ts
 * import { form, maxLength } from '@angular/forms/signals';
 * import { dcValidateFileUpload } from '@jcdfr/ng-deco/file-upload';
 *
 * readonly accept = signal('image/*,.pdf');
 * // Multi-step form: the files step is not rendered when the summary step submits.
 * readonly wizardForm = form(this.model, (path) => {
 *   dcValidateFileUpload(path.files, {
 *     accept: () => this.accept(),
 *     maxFileSize: 5_000_000,
 *     message: 'Some files no longer match the accepted formats or size',
 *   });
 *   maxLength(path.files, 3);
 * });
 * ```
 *
 * @see {@link dcFileUploadViolations}
 */
export const dcValidateFileUpload = <
  TValue extends readonly File[],
  TPathKind extends PathKind = PathKind.Root,
>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  constraints: {
    accept?: DcMaybeLogic<TValue, string | undefined, TPathKind>;
    maxFileSize?: DcMaybeLogic<TValue, number | undefined, TPathKind>;
    message?: DcMaybeLogic<TValue, string, TPathKind>;
  },
): void => {
  validate(path, (ctx) => {
    const errors = dcFileUploadViolations(ctx.value(), {
      accept: _readLogic(constraints.accept, ctx),
      maxFileSize: _readLogic(constraints.maxFileSize, ctx),
    });
    return errors
      ? { kind: 'dcFileUpload', message: _readLogic(constraints.message, ctx) }
      : undefined;
  });
};

/**
 * Creates a Reactive Forms validator that reports file constraint violations under `dcFileUpload`.
 *
 * Use with controls whose value is a file array or `null`. The rendered file picker corrects its
 * value, but the control can be validated while the picker is not rendered (multi-step forms,
 * hidden tabs, value set elsewhere). The returned validator wraps the framework-independent result in
 * `{ dcFileUpload: errors }` and returns `null` when valid, without filtering the control value.
 *
 * This validator does not require a file or infer a count limit from the component's
 * `multiple` or `maxLength` inputs; configure those validation rules separately.
 *
 * @param constraints Allowed file types and maximum size and count.
 * @returns A validator for file-array controls, with constraint details under `dcFileUpload`
 * (`DcFileUploadViolations`).
 *
 * @example
 * ```ts
 * import { FormControl } from '@angular/forms';
 * import { dcFileUploadValidator } from '@jcdfr/ng-deco/file-upload';
 *
 * const filesControl = new FormControl<File[]>([], {
 *   nonNullable: true,
 *   validators: dcFileUploadValidator({
 *     accept: 'image/*,.pdf',
 *     maxFileSize: 5_000_000,
 *     maxFiles: 3,
 *   }),
 * });
 * ```
 *
 * @see {@link DcFileUploadConstraints}
 * @see {@link DcFileUploadViolations}
 * @see {@link dcFileUploadViolations}
 */
export const dcFileUploadValidator = (constraints: DcFileUploadConstraints): ValidatorFn => {
  return (control: AbstractControl<readonly File[] | null>): ValidationErrors | null => {
    const errors = dcFileUploadViolations(control.value, constraints);
    return errors ? { dcFileUpload: errors } : null;
  };
};
