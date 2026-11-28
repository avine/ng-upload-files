import { Clipboard } from '@angular/cdk/clipboard';
import {
  Component,
  computed,
  effect,
  inject,
  model,
  output,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { _OfTypeBooleanPipe, _StateValuePipe } from '../_demo-state-pipes';
import { _patchDemoStateWithUnsafeCommand } from '../_demo-state-utils';
import { DC_DEMO_STATE_QUERY_PARAM } from '../demo-state-const';
import type { dcDemoProp } from '../demo-state-prop'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.
import type { DcDemoState } from '../demo-state-types';
import { stringifyDcDemoState } from '../demo-state-utils';

/**
 * Edits demo signal values with generated controls and copies the current state as a URL.
 *
 * Supply a state record created with `dcDemoProp`. Nonempty boolean-only choices
 * render a slide toggle that cycles values; other nonempty choices render a select.
 * Properties with no choices have no control. Optional configured headings appear
 * before their controls, and edits write directly to the nested signals without
 * replacing the state model or emitting `propChange`.
 *
 * The constructor registers an effect that applies nonempty `demoState` query
 * commands when the query value changes. It validates property names and allowed
 * choices, logging and skipping invalid entries. Object and array choices generally
 * cannot be restored from JSON because validation requires matching references.
 * Changes to the state record alone do not trigger the URL patch effect.
 *
 * @typeParam T Shape of the demo state's property values.
 *
 * @example
 * Import the form and create signal choices in the consuming component:
 * ```ts
 * import { Component } from '@angular/core';
 * import { DcDemoStateForm, dcDemoProp } from '../demo';
 *
 * @Component({
 *   imports: [DcDemoStateForm],
 *   templateUrl: './demo.html',
 * })
 * export class Demo {
 *   state = { size: dcDemoProp(['small', 'large']) };
 * }
 * ```
 * Bind the state in `demo.html`:
 * ```html
 * <dc-demo-state-form [state]="state" />
 * ```
 *
 * @example
 * Create a URL command for a route that renders the form:
 * ```ts
 * const url = new URL('https://example.com/demo');
 * url.searchParams.set('demoState', JSON.stringify({ size: 'large' }));
 * // Loading this URL applies 'large' if it is an allowed value for size.
 * ```
 *
 * @see {@link dcDemoProp}
 * @see {@link DcDemoState}
 * @see {@link DC_DEMO_STATE_QUERY_PARAM}
 * @see {@link stringifyDcDemoState}
 */
@Component({
  selector: 'dc-demo-state-form',
  host: { class: 'dc-demo-state-form' },
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTooltipModule,
    _OfTypeBooleanPipe,
    _StateValuePipe,
  ],
  templateUrl: './demo-state-form.html',
  styleUrls: ['./demo-state-form.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class DcDemoStateForm<T> {
  /** Clipboard writer used by the copy-link button. */
  private clipboard = inject(Clipboard);

  /**
   * Required live signal record used to generate and update the controls.
   *
   * Control interactions update its nested signals, not the model's record value.
   *
   * @see {@link DcDemoState}
   */
  state = model.required<DcDemoState<T>>();

  /**
   * Declared property-key output; current controls and URL patches do not emit it.
   */
  propChange = output<keyof T>();

  /** Enumerable state keys in the order used to render controls. */
  protected props = computed(() => Object.keys(this.state()) as (keyof T)[]);

  /**
   * Current serialized command from the activated route's query parameters.
   *
   * @see {@link DC_DEMO_STATE_QUERY_PARAM}
   */
  private command = toSignal<string | undefined>(
    inject(ActivatedRoute).queryParams.pipe(
      map((queryParams) => queryParams[DC_DEMO_STATE_QUERY_PARAM]),
    ),
  );

  /**
   * Registers URL-command patching without tracking state-record changes.
   *
   * @see {@link _patchDemoStateWithUnsafeCommand}
   */
  constructor() {
    effect(() => {
      const command = this.command();
      if (!command) {
        return;
      }
      _patchDemoStateWithUnsafeCommand(
        untracked(() => this.state()),
        command,
      );
    });
  }

  /**
   * Copies the current browser URL with its demo-state parameter replaced by signal values.
   *
   * Other query parameters and the fragment are preserved. The browser location
   * is not changed, and clipboard success is not exposed.
   *
   * @see {@link DC_DEMO_STATE_QUERY_PARAM}
   * @see {@link stringifyDcDemoState}
   */
  protected copyLinkToClipboard() {
    const url = new URL(window.location.href);
    url.searchParams.delete(DC_DEMO_STATE_QUERY_PARAM);
    url.searchParams.append(DC_DEMO_STATE_QUERY_PARAM, stringifyDcDemoState(this.state()));

    this.clipboard.copy(url.toString());
  }
}
