/**
 * Defines responsive column counts used to calculate the minimum width of tiles.
 *
 * All four counts are required and should be positive. Breakpoints use the theme's
 * viewport widths; an explicit item width on the container bypasses these counts.
 */
export interface DcTileColumnCountMap {
  /** Column count below the theme's small viewport breakpoint. */
  xs: number;
  /** Column count from the small viewport breakpoint up to the medium breakpoint. */
  sm: number;
  /** Column count from the medium viewport breakpoint up to the large breakpoint. */
  md: number;
  /** Column count at and above the large viewport breakpoint. */
  lg: number;
}
