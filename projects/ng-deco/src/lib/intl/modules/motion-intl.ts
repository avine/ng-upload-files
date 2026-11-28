import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines the motion-preference selector label and option labels.
 *
 * @see {@link DC_MOTION_INTL}
 */
export interface DcMotionIntl {
  /** Label for the motion-preference control group. */
  label: string;
  /** Label for enabling animation effects. */
  enabled: string;
  /** Label for reducing animation effects. */
  reduced: string;
  /** Label for following the system motion preference. */
  system: string;
}

/**
 * Provides a root-scoped writable signal containing motion-preference labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcMotionIntl}
 * @see {@link provideDcIntl}
 */
export const DC_MOTION_INTL = new InjectionToken('DC_MOTION_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcMotionIntl>({
      label: '',
      enabled: '',
      reduced: '',
      system: '',
    }),
});
