import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  validate,
  type LogicFn,
  type PathKind,
  type SchemaPath,
  type SchemaPathRules,
} from '@angular/forms/signals';
import type { DcFileUploadConstraints } from './file-upload-types';
import { dcFileUploadViolations } from './file-upload-violations';

/** A constraint value, either fixed or read from the field context (e.g. another field or a signal). */
type DcMaybeLogic<TValue, TReturn, TPathKind extends PathKind> =
  TReturn | LogicFn<TValue, TReturn, TPathKind>;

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
    const read = <TReturn>(option: DcMaybeLogic<TValue, TReturn, TPathKind>): TReturn =>
      typeof option === 'function' ? (option as LogicFn<TValue, TReturn, TPathKind>)(ctx) : option;
    const errors = dcFileUploadViolations(ctx.value(), {
      accept: read(constraints.accept),
      maxFileSize: read(constraints.maxFileSize),
    });
    return errors ? { kind: 'dcFileUpload', message: read(constraints.message) } : undefined;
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
 * @returns A validator for file-array controls, with constraint details under `dcFileUpload`.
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
 * @see {@link dcFileUploadViolations}
 */
export const dcFileUploadValidator = (constraints: DcFileUploadConstraints): ValidatorFn => {
  return (control: AbstractControl<readonly File[] | null>): ValidationErrors | null => {
    const errors = dcFileUploadViolations(control.value, constraints);
    return errors ? { dcFileUpload: errors } : null;
  };
};
