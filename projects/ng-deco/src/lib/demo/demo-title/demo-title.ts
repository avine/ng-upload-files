import { Component, inject, ViewEncapsulation } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
//import { DcIcon } from '../icon';

/**
 * Displays the current route snapshot's title and optional icon as a level-one heading.
 *
 * Configure the route's `title` and `data.icon` to supply the content. A missing
 * title displays `[MISSING ROUTE TITLE]`, and a falsy icon is omitted. Values are
 * captured at construction rather than subscribed to for subsequent route changes.
 *
 * @example
 * For a route configured with `title: 'Demo'` and `data: { icon: 'settings' }`:
 * ```html
 * <dc-demo-title />
 * ```
 *
 * @see {@link DcIcon}
 */
@Component({
  selector: 'dc-demo-title',
  host: {
    class: 'dc-demo-title mat-font-headline-lg',
    role: 'heading',
    'aria-level': '1',
  },
  imports: [MatIconModule /*, DcIcon */],
  templateUrl: './demo-title.html',
  styleUrl: './demo-title.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DcDemoTitle {
  /** Route snapshot captured when the heading is constructed. */
  private snapshot = inject(ActivatedRoute).snapshot;

  /**
   * Optional icon name from the captured route's `data.icon`.
   *
   * @see {@link DcIcon}
   */
  protected icon = this.snapshot.data['icon'];

  /** Resolved title from the captured route, with a template fallback if absent. */
  protected title = this.snapshot.title;
}
