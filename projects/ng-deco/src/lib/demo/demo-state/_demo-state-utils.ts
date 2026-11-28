import type { dcDemoProp } from './demo-state-prop'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { DcDemoState } from './demo-state-types';
import { parseDcDemoState } from './demo-state-utils';

/**
 * Applies valid property values from an untrusted JSON command to existing demo signals.
 *
 * Unknown properties and values absent from a property's choices are logged and
 * skipped independently. Validation uses `includes`, so parsed object and array
 * values normally fail the reference-identity check. Parsing or patching errors
 * are caught and logged; earlier successful writes are not rolled back.
 *
 * @internal
 * @typeParam T Shape of the state being patched.
 * @param demoState Live signals to update without replacing the state record.
 * @param command JSON object string, typically from the demo-state query parameter.
 *
 * @example
 * ```ts
 * import { dcDemoProp } from '../demo';
 *
 * const state = { size: dcDemoProp(['small', 'large']) };
 * _patchDemoStateWithUnsafeCommand(state, '{"size":"large"}');
 * state.size(); // 'large'
 * ```
 *
 * @see {@link DcDemoState}
 * @see {@link dcDemoProp}
 * @see {@link parseDcDemoState}
 */
export const _patchDemoStateWithUnsafeCommand = <T>(demoState: DcDemoState<T>, command: string) => {
  try {
    Object.entries(parseDcDemoState(command)).forEach(([prop, value]) => {
      const demoProp = demoState[prop as keyof T] as DcDemoState<T>[keyof T] | undefined;
      if (!demoProp) {
        console.error('_patchDemoStateWithUnsafeCommand: invalid prop', prop);
        return;
      }
      if (!(demoProp.values as unknown[]).includes(value)) {
        console.error('_patchDemoStateWithUnsafeCommand: invalid value', value);
        return;
      }

      demoProp.set(value as T[keyof T]); // The `prop` and `value` seems fine! Let's update the signal.
    });
  } catch {
    console.error('_patchDemoStateWithUnsafeCommand: invalid command', command);
  }
};
