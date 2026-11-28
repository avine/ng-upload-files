import {
  booleanAttribute,
  Component,
  computed,
  input,
  numberAttribute,
  ViewEncapsulation,
} from '@angular/core';
import { DC_DEMO_LOREMS } from './demo-lorem-utils';

/**
 * Renders a configurable number of fixed placeholder paragraphs for demos.
 *
 * Text cycles through the available paragraphs when `count` exceeds the source
 * list length. By default, one paragraph is rendered inside a `p` element.
 *
 * @example
 * ```html
 * <dc-demo-lorem count="2" noLastMargin />
 * <span><dc-demo-lorem noTag /></span>
 * ```
 *
 * @see {@link DC_DEMO_LOREMS}
 */
@Component({
  selector: 'dc-demo-lorem',
  host: { class: 'dc-demo-lorem' },
  templateUrl: './demo-lorem.html',
  styleUrl: './demo-lorem.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DcDemoLorem {
  /**
   * Number of paragraphs, initially `1`, with numeric attribute coercion.
   *
   * Must be a valid array length (a nonnegative integer); invalid lengths throw
   * when the paragraph list is computed. A count of `0` renders no text.
   */
  count = input(1, { transform: numberAttribute });

  /** Renders text without paragraph elements when true; initially `false`. */
  noTag = input(false, { transform: booleanAttribute });

  /**
   * Removes the last paragraph's bottom margin when true; initially `false`.
   *
   * Has no effect when `noTag` is enabled.
   */
  noLastMargin = input(false, { transform: booleanAttribute });

  /**
   * Paragraph text selected cyclically from the fixed source list.
   *
   * @see {@link DC_DEMO_LOREMS}
   */
  protected lorems = computed(() =>
    Array<string>(this.count())
      .fill('')
      .map((_, index) => DC_DEMO_LOREMS[index % DC_DEMO_LOREMS.length]),
  );
}
