/** URL query-parameter name used to read and copy serialized demo state commands. */
export const DC_DEMO_STATE_QUERY_PARAM = 'demoState';

/**
 * Reserved JSON string used to represent top-level `undefined` demo-state values.
 *
 * Parsing treats this exact string as `undefined`, so it cannot be distinguished
 * from a real state value containing the same string.
 */
export const DC_DEMO_STATE_UNDEFINED_PLACEHOLDER = '__undefined__';
