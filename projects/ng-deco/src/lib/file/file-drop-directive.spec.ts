import { Component, isSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DcFileDrop } from './file-drop-directive';

function dragEvent(type: string, files: File[] = [], types = ['Files']): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { types, files, dropEffect: 'none' },
  });
  return event;
}

@Component({
  imports: [DcFileDrop],
  template: `
    <div
      #drop="dcFileDrop"
      dcFileDrop
      [dcFileDropDisabled]="disabled()"
      (dcFileDropReceived)="dropped.set($event)"
    >
      <span>child</span>
      <p>{{ drop.dragging() }}</p>
    </div>
  `,
})
class Host {
  readonly disabled = signal(false);
  readonly dropped = signal<File[] | null>(null);
}

describe('DcFileDrop', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const zone: HTMLElement = fixture.nativeElement.querySelector('[dcFileDrop]');
    const child: HTMLElement = fixture.nativeElement.querySelector('span');
    const dragging = () => fixture.nativeElement.querySelector('p').textContent.trim();
    return { fixture, zone, child, dragging };
  };

  it('tracks the dragging state across child elements', async () => {
    const { fixture, zone, child, dragging } = await setup();

    zone.dispatchEvent(dragEvent('dragenter'));
    child.dispatchEvent(dragEvent('dragenter'));
    zone.dispatchEvent(dragEvent('dragleave'));
    await fixture.whenStable();
    expect(dragging()).toBe('true');

    child.dispatchEvent(dragEvent('dragleave'));
    await fixture.whenStable();
    expect(dragging()).toBe('false');
  });

  it('exposes the dragging state as read-only', async () => {
    const { fixture } = await setup();
    const drop = fixture.debugElement.query(By.directive(DcFileDrop)).injector.get(DcFileDrop);
    expect(isSignal(drop.dragging)).toBe(true);
    expect('set' in drop.dragging).toBe(false);
  });

  it('ignores drags without files', async () => {
    const { fixture, zone, dragging } = await setup();
    const event = dragEvent('dragenter', [], ['text/plain']);
    zone.dispatchEvent(event);
    await fixture.whenStable();
    expect(dragging()).toBe('false');
    expect(event.defaultPrevented).toBe(false);
  });

  it('emits dropped files and prevents the browser from opening them', async () => {
    const { fixture, zone } = await setup();
    const file = new File(['x'], 'a.txt');
    const event = dragEvent('drop', [file]);
    zone.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.dropped()).toEqual([file]);
  });

  it('does not emit when disabled', async () => {
    const { fixture, zone } = await setup();
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    const event = dragEvent('drop', [new File(['x'], 'a.txt')]);
    zone.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.dropped()).toBeNull();
  });

  it('emits pasted files', async () => {
    const { fixture, zone } = await setup();
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { files: [file] } });
    zone.dispatchEvent(event);
    expect(fixture.componentInstance.dropped()).toEqual([file]);
  });
});
