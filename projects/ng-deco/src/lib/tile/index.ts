/**
 * Arranges tiles and optional headed groups in responsive grids.
 * @packageDocumentation
 */

import { DcTileContainer } from './tile-container';
import { DcTileGroup } from './tile-group';

export * from './tile-const';
export * from './tile-container';
export * from './tile-group';
export * from './tile-types';

/**
 * Provides the tile container and tile group components as a standalone import bundle.
 *
 * @example
 * ```ts
 * import { Component } from '@angular/core';
 * import { DcTileModule } from '../tile';
 *
 * @Component({
 *   imports: [DcTileModule],
 *   template: '<dc-tile-container><div>Tile</div></dc-tile-container>',
 * })
 * export class Tiles {}
 * ```
 *
 * @see {@link DcTileContainer}
 * @see {@link DcTileGroup}
 */
export const DcTileModule = [DcTileContainer, DcTileGroup] as const;
