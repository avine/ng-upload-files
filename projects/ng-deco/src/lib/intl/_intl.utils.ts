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
