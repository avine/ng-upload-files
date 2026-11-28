import type { DcTileColumnCountMap } from './tile-types';

/**
 * Supplies the tile container's initial responsive counts of one, two, three, and four columns.
 *
 * The counts correspond to the xs, sm, md, and lg viewport ranges respectively.
 *
 * @see {@link DcTileColumnCountMap}
 */
export const DC_TILE_COLUMN_COUNT_MAP: DcTileColumnCountMap = {
  xs: 1,
  sm: 2,
  md: 3,
  lg: 4,
};
