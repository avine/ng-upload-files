import { InjectionToken, type ValueProvider } from '@angular/core';

import { _getAnyIntlConfig } from './_intl.utils';
import type { DC_INTL_CONFIG_EN } from './data/intl-en'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { provideDcIntl } from './intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { DcAlertIntl } from './modules/alert-intl';
import type { DcCarouselIntl } from './modules/carousel-intl';
import type { DcDataFlowDiagramIntl } from './modules/data-flow-diagram-intl';
import type { DcDatePickerIntl } from './modules/date-picker-intl';
import type { DcDialogIntl } from './modules/dialog-intl';
import type { DcFileUploadIntl } from './modules/file-upload-intl';
import type { DcFocusContentIntl } from './modules/focus-content-intl';
import type { DcFontFamilyIntl } from './modules/font-family-intl';
import type { DcFontSizeIntl } from './modules/font-size-intl';
import type { DcIamIntl } from './modules/iam-intl';
import type { DcLayoutIntl } from './modules/layout-intl';
import type { DcLoadingIntl } from './modules/loading-intl';
import type { DcLocaleIdIntl } from './modules/locale-id-intl';
import type { DcMatDatepickerIntl } from './modules/mat-datepicker-intl';
import type { DcMatPaginatorIntl } from './modules/mat-paginator-intl';
import type { DcMatStepperIntl } from './modules/mat-stepper-intl';
import type { DcMotionIntl } from './modules/motion-intl';
import type { DcThemeIntl } from './modules/theme-intl';
import type { DcWeekNumbersIntl } from './modules/week-numbers-intl';

/**
 * Defines a complete set of interface labels and formatters for one locale.
 *
 * Every module is required; configurations are applied as a whole rather than merged with defaults.
 * Supply one configuration per exact locale identifier through application-level providers.
 *
 * @example
 * Customize file-picker labels while retaining the remaining English configuration.
 * ```ts
 * import { DC_INTL_CONFIG_EN, type DcIntlConfig } from '../intl';
 *
 * const config: DcIntlConfig = {
 *   ...DC_INTL_CONFIG_EN,
 *   fileUpload: { ...DC_INTL_CONFIG_EN.fileUpload, browse: 'Choose files' },
 * };
 * ```
 *
 * @see {@link provideDcIntl}
 * @see {@link DC_INTL_CONFIG_EN}
 */
export interface DcIntlConfig {
  /**
   * Alert close-button labels.
   * @see {@link DcAlertIntl}
   */
  alert: DcAlertIntl;
  /**
   * Carousel role descriptions and navigation labels.
   * @see {@link DcCarouselIntl}
   */
  carousel: DcCarouselIntl;
  /**
   * Diagram selector and toolbar labels.
   * @see {@link DcDataFlowDiagramIntl}
   */
  dataFlowDiagram: DcDataFlowDiagramIntl;
  /**
   * Date-range and week-range picker labels.
   * @see {@link DcDatePickerIntl}
   */
  datePicker: DcDatePickerIntl;
  /**
   * Fallback dialog action labels.
   * @see {@link DcDialogIntl}
   */
  dialog: DcDialogIntl;
  /**
   * File-picker labels, constraint and rejection messages, and live-announcement formatters.
   * @see {@link DcFileUploadIntl}
   */
  fileUpload: DcFileUploadIntl;
  /**
   * Skip-to-content labels.
   * @see {@link DcFocusContentIntl}
   */
  focusContent: DcFocusContentIntl;
  /**
   * Font-family selector labels.
   * @see {@link DcFontFamilyIntl}
   */
  fontFamily: DcFontFamilyIntl;
  /**
   * Font-size selector and option labels.
   * @see {@link DcFontSizeIntl}
   */
  fontSize: DcFontSizeIntl;
  /**
   * Empty-role placeholder labels.
   * @see {@link DcIamIntl}
   */
  iam: DcIamIntl;
  /**
   * Layout region and mobile navigation labels.
   * @see {@link DcLayoutIntl}
   */
  layout: DcLayoutIntl;
  /**
   * Loading indicator labels.
   * @see {@link DcLoadingIntl}
   */
  loading: DcLoadingIntl;
  /**
   * Language-selector labels.
   * @see {@link DcLocaleIdIntl}
   */
  localeId: DcLocaleIdIntl;
  /**
   * Material datepicker labels.
   * @see {@link DcMatDatepickerIntl}
   */
  matDatepicker: DcMatDatepickerIntl;
  /**
   * Material paginator labels, excluding the range formatter.
   * @see {@link DcMatPaginatorIntl}
   */
  matPaginator: DcMatPaginatorIntl;
  /**
   * Material step-state labels.
   * @see {@link DcMatStepperIntl}
   */
  matStepper: DcMatStepperIntl;
  /**
   * Motion-preference selector labels.
   * @see {@link DcMotionIntl}
   */
  motion: DcMotionIntl;
  /**
   * Theme-selector labels.
   * @see {@link DcThemeIntl}
   */
  theme: DcThemeIntl;
  /**
   * Week-number ruler labels and accessible-name formatter.
   * @see {@link DcWeekNumbersIntl}
   */
  weekNumbers: DcWeekNumbersIntl;
}

/**
 * Injects the locale-to-configuration map used for interface-label selection.
 *
 * Has no default factory; provide a non-empty map before injecting the internationalization service.
 *
 * @see {@link DcIntlConfig}
 * @see {@link provideDcIntlConfig}
 */
export const DC_INTL_CONFIG = new InjectionToken<Record<string, DcIntlConfig>>('DC_INTL_CONFIG');

/**
 * Provides a non-empty locale-to-configuration map without initializing module-label signals.
 *
 * The map is supplied by reference, with no cloning, merging or locale-key normalization.
 * Prefer the complete internationalization provider for automatic initialization.
 *
 * @param configMap Complete configurations keyed by exact locale identifier.
 * @throws If the map has no keys.
 * @returns A value provider for the locale map.
 *
 * @example
 * Supply the map when initialization is managed separately.
 * ```ts
 * import { DC_INTL_CONFIG_EN, provideDcIntlConfig } from '../intl';
 *
 * const providers = [provideDcIntlConfig({ 'en-US': DC_INTL_CONFIG_EN })];
 * ```
 *
 * @see {@link DcIntlConfig}
 * @see {@link DC_INTL_CONFIG}
 * @see {@link provideDcIntl}
 * @see {@link DC_INTL_CONFIG_EN}
 */
export const provideDcIntlConfig = (configMap: Record<string, DcIntlConfig>): ValueProvider => {
  if (!_getAnyIntlConfig(configMap)) {
    throw new Error('provideDcIntlConfig: you must provide at least one configuration.');
  }
  return {
    provide: DC_INTL_CONFIG,
    useValue: configMap,
  };
};
