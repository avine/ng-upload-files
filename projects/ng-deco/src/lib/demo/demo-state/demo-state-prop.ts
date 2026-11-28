import { signal } from '@angular/core';
import type { DcDemoProp, DcDemoPropConfig } from './demo-state-types';

/**
 * Creates a writable signal with an ordered set of demo values and a cycling method.
 *
 * The initial value is `config.defaultValue` when that property is present,
 * including an explicit `undefined`; otherwise it is the first allowed value.
 * An empty values array logs a warning but still creates the signal, so supply
 * at least one value for meaningful cycling and form controls.
 *
 * `next()` advances using `indexOf` and wraps to the first value. If the current
 * value is absent from the list, it selects the first value. Direct `set()` and
 * `update()` calls are not restricted to the allowed values.
 *
 * @typeParam T Type of the signal value and its allowed choices.
 * @param values Ordered choices, retained by reference rather than copied.
 * @param config Initial-value and optional form-heading configuration.
 * @returns A writable signal with `next`, `values`, and `config` attached.
 *
 * @example
 * ```ts
 * import { dcDemoProp } from '../demo';
 *
 * const size = dcDemoProp(['small', 'large'], { defaultValue: 'large' });
 * size(); // 'large'
 * size.next();
 * size(); // 'small'
 * ```
 *
 * @see {@link DcDemoProp}
 * @see {@link DcDemoPropConfig}
 */
export const dcDemoProp = <T>(
  values: readonly T[],
  config: DcDemoPropConfig<T> = {},
): DcDemoProp<T> => {
  if (!values.length) {
    console.warn('dcDemoProp: cannot be defined from an empty array.');
  }
  const defaultValue = 'defaultValue' in config ? config.defaultValue! : values[0]!;

  const prop = signal<T>(defaultValue) as DcDemoProp<T>;

  prop.next = () => {
    const nextIndex = (values.indexOf(prop()) + 1) % values.length;
    prop.set(values[nextIndex]!);
  };

  prop.values = values;

  prop.config = config;

  return prop;
};
