import { InjectionToken, signal } from '@angular/core';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Defines labels for data-flow diagram selectors and toolbar actions.
 *
 * @see {@link DC_DATA_FLOW_DIAGRAM_INTL}
 */
export interface DcDataFlowDiagramIntl {
  /** Label for the node selector. */
  nodes: string;
  /** Label for the connection-type selector. */
  flowType: string;
  /** Label for collapsing node labels. */
  collapseLabels: string;
  /** Label for resetting node positions. */
  resetPositions: string;
  /** Label for toggling selection. */
  toggleSelection: string;
  /** Label for saving the diagram. */
  save: string;
}

/**
 * Provides a root-scoped writable signal containing data-flow diagram labels.
 *
 * All labels are initially empty; configure them through application-level internationalization providers.
 *
 * @see {@link DcDataFlowDiagramIntl}
 * @see {@link provideDcIntl}
 */
export const DC_DATA_FLOW_DIAGRAM_INTL = new InjectionToken('DC_DATA_FLOW_DIAGRAM_INTL', {
  providedIn: 'root',
  factory: () =>
    signal<DcDataFlowDiagramIntl>({
      nodes: '',
      flowType: '',
      collapseLabels: '',
      resetPositions: '',
      toggleSelection: '',
      save: '',
    }),
});
