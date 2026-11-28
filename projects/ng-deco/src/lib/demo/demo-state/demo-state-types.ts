import type { WritableSignal } from '@angular/core';
import type { dcDemoProp } from './demo-state-prop'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Optional initial-value and form-heading settings for a cycling demo signal.
 *
 * @typeParam T Type of the signal's value.
 * @see {@link dcDemoProp}
 */
export type DcDemoPropConfig<T> = Partial<{
  /**
   * Initial value used when this property is present, even if `undefined`.
   *
   * If omitted, the factory uses the first allowed value. The configured value
   * is not checked against the allowed values.
   */
  defaultValue: T;
  /** Optional heading displayed before this property's control in the demo form. */
  withHeading?: string;
}>;

/**
 * Writable demo signal augmented with allowed choices, configuration, and cycling.
 *
 * Ordinary signal writes remain available and do not validate allowed choices.
 *
 * @typeParam T Type of the current value and allowed choices.
 * @see {@link WritableSignal}
 * @see {@link dcDemoProp}
 */
export type DcDemoProp<T> = WritableSignal<T> & {
  /** Advances to the next allowed value, wrapping or starting at the first value. */
  next(): void;
  /** Ordered choices used for cycling, form controls, and URL patch validation. */
  values: readonly T[];
  /**
   * Settings retained from signal creation.
   *
   * @see {@link DcDemoPropConfig}
   */
  config: DcDemoPropConfig<T>;
};

/**
 * Record of cycling demo signals keyed by the properties of a value-shape type.
 *
 * Each entry uses the union of `T`'s property value types, rather than preserving
 * a separate value type for each key. This describes live signals, not the plain
 * values stored in a serialized state command.
 *
 * @typeParam T Shape defining the state keys and their possible value types.
 * @see {@link DcDemoProp}
 */
export type DcDemoState<T> = Record<keyof T, DcDemoProp<T[keyof T]>>;
