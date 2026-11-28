import type { DcIntlConfig } from './intl-config';

/**
 * Returns the configuration for the first key in JavaScript object-key order, or `undefined` for an empty map.
 *
 * @param configMap Configurations keyed by locale identifier.
 * @see {@link DcIntlConfig}
 */
export const _getAnyIntlConfig = (configMap: Record<string, DcIntlConfig>) => {
  const localeIdList = Object.keys(configMap);

  return localeIdList.length ? configMap[localeIdList[0]] : undefined;
};

/**
 * Lowercases the first character of a message, to embed it in the middle of a sentence.
 *
 * @param text Message to embed, e.g. a rejection message starting with a capital.
 * @param locale Locale used for lowercasing.
 */
export const _lowerFirst = (text: string, locale: string): string =>
  text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);
