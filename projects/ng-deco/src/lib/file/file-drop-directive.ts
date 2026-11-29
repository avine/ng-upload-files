import { Directive, booleanAttribute, input, output, signal } from '@angular/core';

/**
 * Turns an element into a headless target for dropped and pasted files.
 *
 * Emits nonempty file arrays without filtering or uploading them. File drag-over and drop
 * events prevent the browser's default action, even when disabled; drags without files are
 * ignored. Pasting prevents the default action only when enabled and clipboard files exist.
 *
 * Import `DcFileDrop` in the consuming component. Make the host or a descendant focusable
 * to receive keyboard paste events, and provide the target's styling and accessible label.
 * The exported directive exposes `dragging()` for visual feedback across nested elements.
 *
 * @example
 * ```html
 * <div
 *   #drop="dcFileDrop"
 *   dcFileDrop
 *   role="group"
 *   tabindex="0"
 *   aria-label="File drop and paste target"
 *   [class.is-dragging]="drop.dragging()"
 *   (dcFileDropReceived)="onFiles($event)"
 * >
 *   Drop files here or focus this area and paste files.
 * </div>
 * ```
 */
@Directive({
  selector: '[dcFileDrop]',
  exportAs: 'dcFileDrop',
  host: {
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
    '(paste)': 'onPaste($event)',
  },
})
export class DcFileDrop {
  /**
   * Disables file emission from drop and paste events; defaults to false.
   * File drag-over and drop events still prevent the browser's default action.
   */
  readonly disabled = input(false, { alias: 'dcFileDropDisabled', transform: booleanAttribute });

  /** Emits a nonempty array of dropped or pasted files when enabled, without filtering. */
  readonly received = output<File[]>({ alias: 'dcFileDropReceived' });

  private readonly isDragging = signal(false);

  /**
   * Tracks active file drags across nested elements; starts false and resets on file drop.
   * Read-only: the directive alone updates it from drag events.
   */
  readonly dragging = this.isDragging.asReadonly();

  /** dragenter/dragleave fire for every child element: a counter avoids flickering. */
  private dragDepth = 0;

  protected onDragEnter(event: DragEvent): void {
    if (this.disabled() || !this.dragEventHasFiles(event)) {
      return;
    }
    event.preventDefault();
    this.dragDepth++;
    this.isDragging.set(true);
  }

  protected onDragOver(event: DragEvent): void {
    if (!this.dragEventHasFiles(event)) {
      return;
    }

    // preventDefault is required to allow dropping; when disabled we show a "forbidden" cursor
    // and still prevent the browser from opening the file.
    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = this.disabled() ? 'none' : 'copy';
    }
  }

  protected onDragLeave(event: DragEvent): void {
    if (this.disabled() || !this.dragEventHasFiles(event)) {
      return;
    }
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (this.dragDepth === 0) {
      this.isDragging.set(false);
    }
  }

  protected onDrop(event: DragEvent): void {
    if (!this.dragEventHasFiles(event)) {
      return;
    }
    event.preventDefault();
    this.dragDepth = 0;
    this.isDragging.set(false);

    if (this.disabled()) {
      return;
    }
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length) {
      this.received.emit(files);
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    if (this.disabled()) {
      return;
    }
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length) {
      event.preventDefault();
      this.received.emit(files);
    }
  }

  /** Whether a drag event carries files (and not text, links, etc.). */
  private dragEventHasFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
  }
}
