import { Component, computed, input, numberAttribute, ViewEncapsulation } from '@angular/core';

/**
 * Stacks projected tile content beneath an optional heading.
 *
 * Place groups inside a tile container to lay out each group as one grid item.
 * A nonempty heading is rendered as an `h3` before the projected content.
 *
 * @example
 * ```html
 * <dc-tile-container>
 *   <dc-tile-group heading="Favorites" [gap]="0.5">
 *     <div>First tile</div>
 *     <div>Second tile</div>
 *   </dc-tile-group>
 *   <dc-tile-group heading="Recent">
 *     <div>Third tile</div>
 *   </dc-tile-group>
 * </dc-tile-container>
 * ```
 */
@Component({
  selector: 'dc-tile-group',
  host: {
    class: 'dc-tile-group',
    '[style]': 'getStyle()',
  },
  templateUrl: './tile-group.html',
  styleUrl: './tile-group.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DcTileGroup {
  /** CSS unit appended to explicit gap and heading-indent values; initially `rem`. */
  units = input('rem');

  /** Space between the heading and projected items, using `units`; falls back to the theme's box-group gap. */
  gap = input(undefined, {
    transform: (value?: number | string) =>
      typeof value === 'string' ? numberAttribute(value) : value,
  });

  /** Left padding of the heading in `units`; when omitted, uses the theme's inline box padding. */
  headingIndent = input(undefined, {
    transform: (value?: number | string) =>
      typeof value === 'string' ? numberAttribute(value) : value,
  });

  /** Optional heading text; omitted or empty text hides the heading element. */
  heading = input<string>();

  protected getStyle = computed(() => {
    const gap = this.gap();
    const headingIndent = this.headingIndent();

    return ([] as string[])
      .concat(
        gap !== undefined ? `--dc-tile-group-gap: ${gap}${this.units()}` : [],
        headingIndent !== undefined
          ? `--dc-tile-group-heading-indent: ${headingIndent}${this.units()}`
          : [],
      )
      .join(';');
  });
}
