import { Pipe, type PipeTransform } from '@angular/core';

/**
 * Identifies nonempty choice lists containing only booleans for demo toggle controls.
 *
 * This internal, impure pipe rechecks values during change detection.
 *
 * @internal
 */
@Pipe({
  name: 'ofTypeBoolean',
  pure: false,
})
export class _OfTypeBooleanPipe implements PipeTransform {
  /**
   * Checks whether every choice is boolean, rejecting an empty list.
   *
   * @param values Choices to inspect.
   * @returns `true` only for a nonempty list of boolean values.
   */
  transform(values: readonly unknown[]): boolean {
    return values.length > 0 && values.every((value) => typeof value === 'boolean');
  }
}

/**
 * Formats demo choice labels as JSON for arrays and values tagged `[object Object]`.
 *
 * Other values use string conversion. This internal pipe uses one-space JSON
 * indentation and does not catch serialization errors, such as those caused by
 * circular values.
 *
 * @internal
 */
@Pipe({
  name: 'stateValue',
})
export class _StateValuePipe implements PipeTransform {
  /**
   * Converts a choice value into its display label.
   *
   * @param value Value to format.
   * @returns One-space-indented JSON for arrays and `[object Object]` values,
   * otherwise `String(value)`.
   */
  transform(value: unknown): string {
    if (Array.isArray(value) || Object.prototype.toString.call(value) === '[object Object]') {
      return JSON.stringify(value, undefined, 1);
    }
    return String(value);
  }
}
