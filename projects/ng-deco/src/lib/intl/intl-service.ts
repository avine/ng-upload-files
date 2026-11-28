import { computed, effect, inject, LOCALE_ID, Service } from '@angular/core';
import { _getAnyIntlConfig } from './_intl.utils';
import type { DC_INTL_CONFIG_EN } from './data/intl-en'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import { DC_INTL_CONFIG, type DcIntlConfig } from './intl-config';
import type { provideDcIntl } from './intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import { DC_ALERT_INTL } from './modules/alert-intl';
import { DC_CAROUSEL_INTL } from './modules/carousel-intl';
import { DC_DATA_FLOW_DIAGRAM_INTL } from './modules/data-flow-diagram-intl';
import { DC_DATE_PICKER_INTL } from './modules/date-picker-intl';
import { DC_DIALOG_INTL } from './modules/dialog-intl';
import { DC_FILE_UPLOAD_INTL } from './modules/file-upload-intl';
import { DC_FOCUS_CONTENT_INTL } from './modules/focus-content-intl';
import { DC_FONT_FAMILY_INTL } from './modules/font-family-intl';
import { DC_FONT_SIZE_INTL } from './modules/font-size-intl';
import { DC_IAM_INTL } from './modules/iam-intl';
import { DC_LAYOUT_INTL } from './modules/layout-intl';
import { DC_LOADING_INTL } from './modules/loading-intl';
import { DC_LOCALE_ID_INTL } from './modules/locale-id-intl';
import { DC_MAT_DATEPICKER_INTL } from './modules/mat-datepicker-intl';
import { DC_MAT_PAGINATOR_INTL } from './modules/mat-paginator-intl';
import { DC_MAT_STEPPER_INTL } from './modules/mat-stepper-intl';
import { DC_MOTION_INTL } from './modules/motion-intl';
import { DC_THEME_INTL } from './modules/theme-intl';
import { DC_WEEK_NUMBERS_INTL } from './modules/week-numbers-intl';

/**
 * Selects a locale configuration and propagates it to writable module-label signals.
 *
 * Configure the locale map and automatic initialization with application-level providers.
 * Selection uses the exact string value of Angular's `LOCALE_ID`; an unavailable key logs a
 * warning and falls back to the first configuration in JavaScript object-key order.
 * A signal-backed `LOCALE_ID.toString()` makes selection reactive, whereas a plain string is fixed.
 * Module signals retain their empty initial values until the initialization effect runs or
 * a configuration is applied explicitly.
 *
 * @example
 * Apply English labels immediately from an Angular injection context.
 * ```ts
 * import { inject } from '@angular/core';
 * import { DC_INTL_CONFIG_EN, DcIntlService } from '../intl';
 *
 * const intl = inject(DcIntlService);
 * intl.setConfig(DC_INTL_CONFIG_EN);
 * ```
 * The locale map must already be provided; this manual update does not change locale selection.
 *
 * @see {@link provideDcIntl}
 * @see {@link DC_INTL_CONFIG}
 * @see {@link DcIntlConfig}
 * @see {@link DC_INTL_CONFIG_EN}
 */
@Service()
export class DcIntlService {
  /** String or signal-backed string object identifying the application locale. */
  private localeId = inject(LOCALE_ID);

  /**
   * Provided configurations keyed by exact locale identifier.
   *
   * @see {@link DC_INTL_CONFIG}
   * @see {@link DcIntlConfig}
   */
  private configs = inject(DC_INTL_CONFIG);

  // NOTE: when adding a new property to the `intl` object,
  // don't forget to update the `setConfig()` method below accordingly. 👇
  /**
   * Writable module signals corresponding to every configuration section.
   *
   * @see {@link DcIntlConfig}
   */
  private readonly intl = {
    /**
     * Alert labels updated when a configuration is applied.
     * @see {@link DC_ALERT_INTL}
     */
    alert: inject(DC_ALERT_INTL),
    /**
     * Carousel labels updated when a configuration is applied.
     * @see {@link DC_CAROUSEL_INTL}
     */
    carousel: inject(DC_CAROUSEL_INTL),
    /**
     * Diagram labels updated when a configuration is applied.
     * @see {@link DC_DATA_FLOW_DIAGRAM_INTL}
     */
    dataFlowDiagram: inject(DC_DATA_FLOW_DIAGRAM_INTL),
    /**
     * Date-picker labels updated when a configuration is applied.
     * @see {@link DC_DATE_PICKER_INTL}
     */
    datePicker: inject(DC_DATE_PICKER_INTL),
    /**
     * Dialog labels updated when a configuration is applied.
     * @see {@link DC_DIALOG_INTL}
     */
    dialog: inject(DC_DIALOG_INTL),
    /**
     * File-picker labels and message formatters updated when a configuration is applied.
     * @see {@link DC_FILE_UPLOAD_INTL}
     */
    fileUpload: inject(DC_FILE_UPLOAD_INTL),
    /**
     * Skip-to-content labels updated when a configuration is applied.
     * @see {@link DC_FOCUS_CONTENT_INTL}
     */
    focusContent: inject(DC_FOCUS_CONTENT_INTL),
    /**
     * Font-family labels updated when a configuration is applied.
     * @see {@link DC_FONT_FAMILY_INTL}
     */
    fontFamily: inject(DC_FONT_FAMILY_INTL),
    /**
     * Font-size labels updated when a configuration is applied.
     * @see {@link DC_FONT_SIZE_INTL}
     */
    fontSize: inject(DC_FONT_SIZE_INTL),
    /**
     * Role-list labels updated when a configuration is applied.
     * @see {@link DC_IAM_INTL}
     */
    iam: inject(DC_IAM_INTL),
    /**
     * Layout labels updated when a configuration is applied.
     * @see {@link DC_LAYOUT_INTL}
     */
    layout: inject(DC_LAYOUT_INTL),
    /**
     * Loading labels updated when a configuration is applied.
     * @see {@link DC_LOADING_INTL}
     */
    loading: inject(DC_LOADING_INTL),
    /**
     * Language-selector labels updated when a configuration is applied.
     * @see {@link DC_LOCALE_ID_INTL}
     */
    localeId: inject(DC_LOCALE_ID_INTL),
    /**
     * Material datepicker labels updated when a configuration is applied.
     * @see {@link DC_MAT_DATEPICKER_INTL}
     */
    matDatepicker: inject(DC_MAT_DATEPICKER_INTL),
    /**
     * Material paginator labels updated when a configuration is applied.
     * @see {@link DC_MAT_PAGINATOR_INTL}
     */
    matPaginator: inject(DC_MAT_PAGINATOR_INTL),
    /**
     * Material stepper labels updated when a configuration is applied.
     * @see {@link DC_MAT_STEPPER_INTL}
     */
    matStepper: inject(DC_MAT_STEPPER_INTL),
    /**
     * Motion labels updated when a configuration is applied.
     * @see {@link DC_MOTION_INTL}
     */
    motion: inject(DC_MOTION_INTL),
    /**
     * Theme labels updated when a configuration is applied.
     * @see {@link DC_THEME_INTL}
     */
    theme: inject(DC_THEME_INTL),
    /**
     * Week-number labels and formatter updated when a configuration is applied.
     * @see {@link DC_WEEK_NUMBERS_INTL}
     */
    weekNumbers: inject(DC_WEEK_NUMBERS_INTL),
  } as const satisfies Record<keyof DcIntlConfig, unknown>;

  /**
   * Reads the configuration matching the locale exactly, or the first map entry after a warning.
   *
   * Reading this computed signal does not itself update module labels.
   * It tracks locale changes only if `LOCALE_ID.toString()` reads a signal.
   *
   * @see {@link DcIntlConfig}
   * @see {@link DcIntlService.init}
   * @see {@link DcIntlService.setConfig}
   */
  readonly config = computed<DcIntlConfig>(() => {
    // THIS IS TRICKY: in case `localeId` is an instance of `DcLocaleId` class, we need to explicitly call `.toString()`
    // to expose the `DcLocaleId.value()` signal as a dependency of this `computed` signal.
    const localeId = this.localeId.toString();

    const config = localeId in this.configs ? this.configs[localeId] : null;
    if (config) {
      return config;
    }
    console.warn(`DcIntlService: unavailable config for localeId "${localeId}"`);
    return _getAnyIntlConfig(this.configs)!;
  });

  /**
   * Creates an effect that applies the selected configuration to all module-label signals.
   *
   * Must be called in an Angular injection context; the complete provider calls it during
   * environment initialization. Updates occur when the effect runs, not synchronously here.
   * Repeated calls create additional effects rather than reusing an existing one.
   *
   * @see {@link provideDcIntl}
   * @see {@link DcIntlService.config}
   * @see {@link DcIntlService.setConfig}
   */
  init() {
    effect(() => this.setConfig(this.config()));
  }

  /**
   * Immediately replaces every module-label signal with its section of a complete configuration.
   *
   * Does not change `LOCALE_ID`, the provided map or the selected configuration signal.
   * A later initialization-effect run can replace this manual update with the selected configuration.
   *
   * @param config Complete labels and formatters to apply without merging.
   * @see {@link DcIntlConfig}
   * @see {@link DcIntlService.config}
   */
  setConfig(config: DcIntlConfig) {
    this.intl.alert.set(config.alert);
    this.intl.carousel.set(config.carousel);
    this.intl.dataFlowDiagram.set(config.dataFlowDiagram);
    this.intl.datePicker.set(config.datePicker);
    this.intl.dialog.set(config.dialog);
    this.intl.fileUpload.set(config.fileUpload);
    this.intl.focusContent.set(config.focusContent);
    this.intl.fontFamily.set(config.fontFamily);
    this.intl.fontSize.set(config.fontSize);
    this.intl.iam.set(config.iam);
    this.intl.layout.set(config.layout);
    this.intl.loading.set(config.loading);
    this.intl.localeId.set(config.localeId);
    this.intl.matDatepicker.set(config.matDatepicker);
    this.intl.matPaginator.set(config.matPaginator);
    this.intl.matStepper.set(config.matStepper);
    this.intl.motion.set(config.motion);
    this.intl.theme.set(config.theme);
    this.intl.weekNumbers.set(config.weekNumbers);
  }
}
