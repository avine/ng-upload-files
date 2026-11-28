import {
  inject,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import type { DC_INTL_CONFIG_EN } from './data/intl-en'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { DC_INTL_CONFIG_FR } from './data/intl-fr'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import { provideDcIntlConfig, type DcIntlConfig } from './intl-config';
import { DcIntlService } from './intl-service';

/**
 * Provides locale configurations and initializes reactive labels for all supported modules.
 *
 * Keys must exactly match the string value of Angular's `LOCALE_ID`, including any region suffix.
 * An unavailable locale logs a warning and uses the first configuration in JavaScript
 * object-key order; there is no language-prefix matching or automatic English fallback.
 * Initialization creates an effect that writes the selected configuration to module signals.
 * Locale changes are tracked only when converting `LOCALE_ID` to a string reads a signal.
 * This configures interface labels, not date adapters or Angular locale data.
 *
 * @param configMap Non-empty map of locale identifiers to complete configurations.
 * @throws If the map has no keys.
 *
 * @example
 * Configure labels for a fixed application locale.
 * ```ts
 * import { LOCALE_ID, type ApplicationConfig } from '@angular/core';
 * import { DC_INTL_CONFIG_EN, DC_INTL_CONFIG_FR, provideDcIntl } from '../intl';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     { provide: LOCALE_ID, useValue: 'en-US' },
 *     provideDcIntl({ 'en-US': DC_INTL_CONFIG_EN, fr: DC_INTL_CONFIG_FR }),
 *   ],
 * };
 * ```
 *
 * @example
 * Override one module while retaining the other English labels.
 * ```ts
 * import { DC_INTL_CONFIG_EN, provideDcIntl } from '../intl';
 *
 * const providers = provideDcIntl({
 *   'en-US': {
 *     ...DC_INTL_CONFIG_EN,
 *     alert: { close: 'Dismiss alert' },
 *   },
 * });
 * ```
 *
 * @see {@link DcIntlConfig}
 * @see {@link provideDcIntlConfig}
 * @see {@link DcIntlService}
 * @see {@link DC_INTL_CONFIG_EN}
 * @see {@link DC_INTL_CONFIG_FR}
 */
export const provideDcIntl = (
  configMap: Record<string, DcIntlConfig>,
): (Provider | EnvironmentProviders)[] => [
  provideDcIntlConfig(configMap),

  provideEnvironmentInitializer(() => inject(DcIntlService).init()),
];
