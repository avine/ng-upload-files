import {
  booleanAttribute,
  Component,
  computed,
  input,
  numberAttribute,
  ViewEncapsulation,
} from '@angular/core';
import { DC_TILE_COLUMN_COUNT_MAP } from './tile-const';
import type { DcTileColumnCountMap } from './tile-types'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Arranges projected tiles or tile groups in a responsive grid.
 *
 * Column counts determine the minimum tile width at each viewport breakpoint;
 * defining `itemWidth` overrides those counts. Tiles stretch to fill available space.
 * The container includes a padded surface background unless `noBackground` is enabled.
 *
 * @example
 * ```html
 * <dc-tile-container>
 *   <div>First tile</div>
 *   <div>Second tile</div>
 * </dc-tile-container>
 * ```
 *
 * @example
 * Set a minimum tile width in rem instead of responsive column counts.
 * ```html
 * <dc-tile-container [itemWidth]="15" [gap]="1" noBackground>
 *   <div>First tile</div>
 *   <div>Second tile</div>
 * </dc-tile-container>
 * ```
 *
 * @see {@link DC_TILE_COLUMN_COUNT_MAP}
 */
@Component({
  selector: 'dc-tile-container',
  host: {
    class: 'dc-tile-container',
    '[class.dc-tile-container--limit-single-tile-width]': 'limitSingleTileWidth()',
    '[class.dc-tile-container--background]': '!noBackground()',
    '[style]': 'getStyle()',
  },
  template: '<ng-content />',
  styleUrl: './tile-container.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DcTileContainer {
  /** CSS unit appended to explicit gap and item-width values; initially `rem`. */
  units = input('rem');

  /** Space between grid items, using `units`; when omitted, uses the theme's box margin. */
  gap = input(undefined, {
    transform: (value?: number | string) =>
      typeof value === 'string' ? numberAttribute(value) : value,
  });

  /** Minimum tile width in `units`, capped by available width; overrides `columnCountMap` when defined. */
  itemWidth = input(undefined, {
    transform: (value?: number | string) =>
      typeof value === 'string' ? numberAttribute(value) : value,
  });

  // Note: `columnCountMap` has not effect when `itemWidth` is defined.
  /**
   * Responsive column counts used to calculate tile width when `itemWidth` is omitted.
   * Initially uses one, two, three, and four columns at the xs, sm, md, and lg breakpoints.
   *
   * @see {@link DcTileColumnCountMap}
   * @see {@link DC_TILE_COLUMN_COUNT_MAP}
   */
  columnCountMap = input(DC_TILE_COLUMN_COUNT_MAP);

  /** Uses half-fraction grid tracks to limit a lone item's expansion; initially false. */
  limitSingleTileWidth = input(false, { transform: booleanAttribute });

  /** Removes the container's surface background, padding, and rounded corners; initially false. */
  noBackground = input(false, { transform: booleanAttribute });

  protected getStyle = computed(() => {
    const gapStyle = this.sizeStyle('--dc-tile-container-gap', this.gap());

    const itemWidthStyle = this.sizeStyle('--dc-tile-container-item-width-input', this.itemWidth());

    const columnCountMapStyle = this.columnCountMapStyle();

    return [gapStyle, itemWidthStyle, columnCountMapStyle].filter((value) => !!value).join(';');
  });

  private sizeStyle(prop: string, value: number | undefined) {
    if (value === undefined) {
      return undefined;
    }
    return `${prop}: ${value}${this.units()}`;
  }

  private columnCountMapStyle() {
    const { xs, sm, md, lg } = this.columnCountMap();
    return [
      `--dc-tile-container-column-count-xs: ${xs}`,
      `--dc-tile-container-column-count-sm: ${sm}`,
      `--dc-tile-container-column-count-md: ${md}`,
      `--dc-tile-container-column-count-lg: ${lg}`,
    ].join(';');
  }
}
