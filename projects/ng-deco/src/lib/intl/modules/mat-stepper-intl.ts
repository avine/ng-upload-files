import { InjectionToken, signal } from '@angular/core';
import type { MatStepperIntl } from '@angular/material/stepper';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Selects the optional, completed and editable step labels used by the Material stepper adapter.
 *
 * Does not include the Material change-notification subject.
 *
 * @see {@link MatStepperIntl}
 * @see {@link DC_MAT_STEPPER_INTL}
 */
export type DcMatStepperIntl = Pick<
  MatStepperIntl,
  'optionalLabel' | 'completedLabel' | 'editableLabel'
>;

/**
 * Provides a root-scoped writable signal containing Material stepper labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 * Material components require the separate Material internationalization adapter providers to consume this signal.
 *
 * @see {@link DcMatStepperIntl}
 * @see {@link provideDcIntl}
 */
export const DC_MAT_STEPPER_INTL = new InjectionToken('DC_MAT_STEPPER_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcMatStepperIntl>({
      optionalLabel: '',
      completedLabel: '',
      editableLabel: '',
    }),
});
