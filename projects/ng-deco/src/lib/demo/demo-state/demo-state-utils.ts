import { DC_DEMO_STATE_UNDEFINED_PLACEHOLDER } from './demo-state-const';
import type { DcDemoProp, DcDemoState } from './demo-state-types';

/**
 * Serializes the current values of demo signals into a JSON object string.
 *
 * Top-level `undefined` values are replaced by the reserved placeholder. Other
 * values follow normal JSON serialization, including its type conversions and
 * errors for unsupported values. This does not serialize signal methods or config.
 *
 * @param demoState Live demo signals whose current values should be read.
 * @returns A JSON command suitable for a demo-state URL query parameter.
 *
 * @example
 * ```ts
 * import { dcDemoProp, stringifyDcDemoState } from '../demo';
 *
 * const state = { size: dcDemoProp(['small', 'large']) };
 * const command = stringifyDcDemoState(state); // '{"size":"small"}'
 * ```
 *
 * @see {@link DcDemoState}
 * @see {@link DcDemoProp}
 * @see {@link DC_DEMO_STATE_UNDEFINED_PLACEHOLDER}
 * @see {@link parseDcDemoState}
 */
export const stringifyDcDemoState = (demoState: DcDemoState<unknown>): string => {
  const command: Record<string, unknown> = {};

  Object.entries(demoState).forEach(([prop, value]) => {
    const _value = (value as DcDemoProp<unknown>)();
    command[prop] = _value === undefined ? DC_DEMO_STATE_UNDEFINED_PLACEHOLDER : _value;
  });

  return JSON.stringify(command);
};

/**
 * Parses a JSON demo-state command and restores top-level `undefined` placeholders.
 *
 * Although the declared return type describes demo signals, the implementation
 * returns ordinary parsed values: it does not create signals, choices, or config.
 * The expected input is a JSON object; JSON parsing and property-iteration errors
 * propagate, and property names and allowed values are not validated here.
 *
 * Only top-level placeholder strings are restored. Objects and arrays are newly
 * parsed values, so reference identity is not preserved for choice validation.
 *
 * @param command JSON object string containing state property values.
 * @returns Plain parsed values, with reserved top-level strings changed to `undefined`.
 *
 * @example
 * ```ts
 * import { parseDcDemoState } from '../demo';
 *
 * const values = parseDcDemoState('{"size":"large"}');
 * // At runtime, values is the plain object { size: 'large' }, not a signal record.
 * ```
 *
 * @see {@link DcDemoState}
 * @see {@link DC_DEMO_STATE_UNDEFINED_PLACEHOLDER}
 * @see {@link stringifyDcDemoState}
 */
export const parseDcDemoState = (command: string): DcDemoState<unknown> => {
  const demoState = JSON.parse(command);

  Object.entries(demoState).forEach(([prop, value]) => {
    if (value === DC_DEMO_STATE_UNDEFINED_PLACEHOLDER) {
      demoState[prop] = undefined;
    }
  });

  return demoState;
};
