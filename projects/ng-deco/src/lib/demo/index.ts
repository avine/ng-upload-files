/**
 * Provides demo text, route headings, interactive state controls, and screenshot focus helpers.
 * @packageDocumentation
 */

import { DcDemoLorem } from './demo-lorem/demo-lorem';
import { DcDemoStateForm } from './demo-state/demo-state-form/demo-state-form';
import { DcDemoTitle } from './demo-title/demo-title';

export * from './demo-lorem/demo-lorem';
export * from './demo-lorem/demo-lorem-utils';

export * from './demo-state/demo-state-const';
export * from './demo-state/demo-state-form/demo-state-form';
export * from './demo-state/demo-state-prop';
export * from './demo-state/demo-state-types';
export * from './demo-state/demo-state-utils';

export * from './demo-title/demo-title';

export * from './demo-const';

/**
 * Standalone component import array for demo text, route headings, and state controls.
 *
 * This is an import convenience, not an Angular NgModule; individual components
 * can also be imported separately. State helpers and the focus service are not
 * included in the array.
 *
 * @example
 * ```ts
 * import { Component } from '@angular/core';
 * import { DcDemoModule } from '../demo';
 *
 * @Component({
 *   imports: [DcDemoModule],
 *   template: '<dc-demo-title /><dc-demo-lorem count="2" />',
 * })
 * export class Demo {}
 * ```
 *
 * @see {@link DcDemoLorem}
 * @see {@link DcDemoStateContainer}
 * @see {@link DcDemoStateForm}
 * @see {@link DcDemoTitle}
 */
export const DcDemoModule = [DcDemoLorem, DcDemoStateForm, DcDemoTitle] as const;
