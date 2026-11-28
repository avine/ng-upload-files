import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField, maxLength, minLength, required } from '@angular/forms/signals';
import { MatIconRegistry } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { DcFileDrop } from '../file';
import { DC_FILE_UPLOAD_INTL, DC_INTL_CONFIG_EN } from '../intl';
import axe from 'axe-core';
import { DcFileUpload } from './file-upload';
import type { DcFileUploadRejection, DcFileUploadStatusMap } from './file-upload-types';

const file = (name: string, type = 'text/plain') => new File(['content'], name, { type });

/** Text content without icon ligatures (e.g. `folder_open`), as read by users. */
const textWithoutIcons = (element: Element | null | undefined): string | undefined => {
  if (!element) {
    return undefined;
  }
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
  return clone.textContent?.trim();
};

function drop(target: HTMLElement, files: File[]): void {
  const event = new Event('drop', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files } });
  target.dispatchEvent(event);
}

function paste(target: HTMLElement, files: File[]): void {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: { files } });
  target.dispatchEvent(event);
}

function pick(input: HTMLInputElement, files: File[]): void {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

@Component({
  imports: [DcFileUpload, FormField],
  styleUrl: './testing/file-upload-testing.scss',
  encapsulation: ViewEncapsulation.None,
  template: `
    <dc-file-upload
      label="Attachments"
      [accept]="accept()"
      [multiple]="multiple()"
      [fileStatus]="status()"
      [formField]="uploadForm.files"
      (rejected)="rejections.set($event)"
    />
  `,
})
class SignalFormsHost {
  readonly accept = signal('');
  readonly multiple = signal(true);
  readonly maxLength = signal<number | undefined>(2);
  readonly status = signal<DcFileUploadStatusMap | undefined>(undefined);
  readonly rejections = signal<DcFileUploadRejection[]>([]);
  readonly model = signal<{ files: File[] }>({ files: [] });
  readonly uploadForm = form(this.model, (path) => {
    // Signal Forms' required() doesn't treat [] as empty: it only flags the field as required
    // (asterisk). minLength(1) produces the actual error.
    required(path.files);
    minLength(path.files, 1, { message: 'At least one file is required' });
    maxLength(path.files, () => this.maxLength());
  });
}

@Component({
  imports: [DcFileUpload, ReactiveFormsModule],
  template: `<dc-file-upload [formControl]="control" />`,
})
class ReactiveFormsHost {
  readonly control = new FormControl<File[]>([], { nonNullable: true });
}

@Component({
  imports: [DcFileUpload, ReactiveFormsModule],
  template: `<dc-file-upload [formControl]="control" [maxLength]="1" />`,
})
class LimitedReactiveFormsHost {
  readonly control = new FormControl<File[]>([], { nonNullable: true });
}

describe('DcFileUpload', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: DC_FILE_UPLOAD_INTL,
          useFactory: () => signal(DC_INTL_CONFIG_EN.fileUpload),
        },
      ],
    });
    TestBed.inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-rounded');
  });

  afterEach(() => vi.restoreAllMocks());

  describe('with Signal Forms', () => {
    const setup = async () => {
      const fixture = TestBed.createComponent(SignalFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const zone = el.querySelector<HTMLElement>('.dc-file-upload__zone')!;
      const browseDebug = fixture.debugElement.query(By.css('.dc-file-upload__zone button'));
      const browse = browseDebug.nativeElement as HTMLButtonElement;
      const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
      const upload = fixture.debugElement.query(By.directive(DcFileUpload))
        .componentInstance as DcFileUpload;
      const fileDrop = fixture.debugElement
        .query(By.directive(DcFileDrop))
        .injector.get(DcFileDrop);
      const names = () =>
        Array.from(el.querySelectorAll('.dc-file-upload-item__name')).map((n) =>
          n.textContent?.trim(),
        );
      const errors = () =>
        Array.from(el.querySelectorAll('.dc-file-upload__errors > div')).map((n) =>
          n.textContent?.trim(),
        );
      const rejectionMeta = () =>
        Array.from(
          el.querySelectorAll('dc-file-upload-item[rejected] .dc-file-upload-item__meta'),
        ).map((meta) => meta.textContent?.trim());
      const hints = () =>
        Array.from(
          el.querySelectorAll('.dc-file-upload__constraint-hint span:not(.dc-file-upload__sep)'),
        ).map((hint) => hint.textContent?.trim());
      return {
        fixture,
        host: fixture.componentInstance,
        el,
        zone,
        browseDebug,
        browse,
        input,
        upload,
        fileDrop,
        names,
        errors,
        rejectionMeta,
        hints,
      };
    };

    it('adds dropped files to the form value and lists them', async () => {
      const { fixture, host, zone, names } = await setup();
      const a = file('a.txt');
      drop(zone, [a]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a]);
      expect(names()).toEqual(['a.txt']);
    });

    it('uses maxLength from the schema as maxFiles', async () => {
      const { fixture, host, zone, names, errors, rejectionMeta } = await setup();
      const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
      drop(zone, [a, b, c]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b]);
      expect(host.rejections()).toEqual([{ file: c, reason: 'maxFiles' }]);
      expect(names()).toEqual(['a.txt', 'b.txt', 'c.txt']);
      // Rejection text lives in the item's metadata alongside its icon and file size.
      expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 2 files reached')]);
      expect(errors()).toEqual([]);
    });

    it.each([true, false])(
      'blocks all additions without rejections or touch at limit zero (multiple=%s)',
      async (multiple) => {
        const { fixture, host, el, zone, browseDebug, browse, input, upload, fileDrop, hints } =
          await setup();
        host.multiple.set(multiple);
        host.maxLength.set(0);
        await fixture.whenStable();
        const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
        const received = vi.spyOn(fileDrop.received, 'emit');
        const rejected = vi.spyOn(upload.rejected, 'emit');
        const touch = vi.spyOn(upload.touch, 'emit');

        expect(browse.disabled).toBe(true);
        expect(input.disabled).toBe(true);
        expect(fileDrop.disabled()).toBe(true);
        expect(hints()).toEqual(['File limit reached']);
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')).toBeNull();

        drop(zone, [file('dropped.txt')]);
        paste(zone, [file('pasted.txt')]);
        browse.click();
        // Also exercise the handler guard, bypassing native disabled-button behavior.
        browseDebug.triggerEventHandler('click', new MouseEvent('click'));
        // A picker opened before the limit changed can still dispatch a change event.
        pick(input, [file('picked.txt')]);
        await fixture.whenStable();

        expect(click).not.toHaveBeenCalled();
        expect(received).not.toHaveBeenCalled();
        expect(rejected).not.toHaveBeenCalled();
        expect(touch).not.toHaveBeenCalled();
        expect(host.model().files).toEqual([]);
        expect(host.rejections()).toEqual([]);
        expect(host.uploadForm.files().touched()).toBe(false);
      },
    );

    it.each([true, false])('treats a negative limit as zero (multiple=%s)', async (multiple) => {
      const { fixture, host, el, zone, browse, input, fileDrop, hints } = await setup();
      host.multiple.set(multiple);
      host.maxLength.set(-2);
      await fixture.whenStable();

      expect(browse.disabled).toBe(true);
      expect(input.disabled).toBe(true);
      expect(fileDrop.disabled()).toBe(true);
      expect(hints()).toEqual(['File limit reached']);
      expect(el.querySelector('.dc-file-upload__main-hint--desktop')).toBeNull();

      drop(zone, [file('dropped.txt')]);
      paste(zone, [file('pasted.txt')]);
      pick(input, [file('picked.txt')]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([]);
      expect(host.rejections()).toEqual([]);
      expect(host.uploadForm.files().touched()).toBe(false);
    });

    it('allows unlimited files in multiple mode when maxLength is undefined', async () => {
      const { fixture, host, el, zone, browse, input, fileDrop, hints } = await setup();
      host.maxLength.set(undefined);
      await fixture.whenStable();
      const [a, b, c, d, e] = ['a.txt', 'b.txt', 'c.txt', 'd.txt', 'e.txt'].map((name) =>
        file(name),
      );

      drop(zone, [a, b, c]);
      await fixture.whenStable();
      paste(zone, [d]);
      await fixture.whenStable();
      pick(input, [e]);
      await fixture.whenStable();

      expect(host.model().files).toEqual([a, b, c, d, e]);
      expect(host.rejections()).toEqual([]);
      expect(host.uploadForm.files().invalid()).toBe(false);
      expect(browse.disabled).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual([]);
      expect(el.querySelector('.dc-file-upload__main-hint--desktop')).not.toBeNull();
    });

    it.each([1, 2])(
      'blocks additions and shows the reached hint when full at a positive limit of %s',
      async (limit) => {
        const { fixture, host, el, zone, browseDebug, browse, input, upload, fileDrop, hints } =
          await setup();
        const files = Array.from({ length: limit }, (_, index) => file(`${index}.txt`));
        host.maxLength.set(limit);
        host.model.set({ files });
        await fixture.whenStable();
        const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
        const received = vi.spyOn(fileDrop.received, 'emit');
        const rejected = vi.spyOn(upload.rejected, 'emit');
        const touch = vi.spyOn(upload.touch, 'emit');

        expect(browse.disabled).toBe(true);
        expect(input.disabled).toBe(true);
        expect(fileDrop.disabled()).toBe(true);
        expect(hints()).toEqual(['File limit reached']);
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')).toBeNull();
        expect(
          el.querySelectorAll('.dc-file-upload-item__action[aria-label^="Remove"]').length,
        ).toBe(limit);

        drop(zone, [file('dropped.txt')]);
        paste(zone, [file('pasted.txt')]);
        browse.click();
        browseDebug.triggerEventHandler('click', new MouseEvent('click'));
        pick(input, [file('picked.txt')]);
        await fixture.whenStable();

        expect(click).not.toHaveBeenCalled();
        expect(received).not.toHaveBeenCalled();
        expect(rejected).not.toHaveBeenCalled();
        expect(touch).not.toHaveBeenCalled();
        expect(host.model().files).toEqual(files);
        expect(host.rejections()).toEqual([]);
        expect(host.uploadForm.files().touched()).toBe(false);
      },
    );

    it.each([undefined, 1, 5, 0.5])(
      'keeps an existing single file replaceable with maxLength=%s',
      async (limit) => {
        const { fixture, host, el, zone, browse, input, fileDrop, hints } = await setup();
        host.multiple.set(false);
        host.maxLength.set(limit);
        await fixture.whenStable();
        const [a, b, c, d] = ['a.txt', 'b.txt', 'c.txt', 'd.txt'].map((name) => file(name));
        drop(zone, [a]);
        await fixture.whenStable();

        expect(browse.disabled).toBe(false);
        expect(input.disabled).toBe(false);
        expect(input.multiple).toBe(false);
        expect(fileDrop.disabled()).toBe(false);
        expect(hints()).toEqual([]);
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')).not.toBeNull();

        drop(zone, [b]);
        await fixture.whenStable();
        expect(host.model().files).toEqual([b]);
        paste(zone, [c]);
        await fixture.whenStable();
        expect(host.model().files).toEqual([c]);
        const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
        browse.click();
        expect(click).toHaveBeenCalledOnce();
        pick(input, [d]);
        await fixture.whenStable();
        expect(host.model().files).toEqual([d]);
        expect(host.rejections()).toEqual([]);
        expect(browse.disabled).toBe(false);
        expect(fileDrop.disabled()).toBe(false);
      },
    );

    it('uses a whole-file limit of one for fractional maxLength in single mode', async () => {
      const { fixture, host, zone, rejectionMeta } = await setup();
      host.multiple.set(false);
      host.maxLength.set(0.5);
      await fixture.whenStable();
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(zone, [a, b]);
      await fixture.whenStable();

      expect(host.model().files).toEqual([a]);
      expect(host.rejections()).toEqual([{ file: b, reason: 'maxFiles' }]);
      expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 1 file reached')]);
    });

    it.each([
      { limit: 0, multiple: true, count: 0 },
      { limit: 0, multiple: false, count: 0 },
      { limit: 2, multiple: true, count: 2 },
    ])(
      'has no AXE violations when full at limit $limit (multiple=$multiple)',
      async ({ limit, multiple, count }) => {
        const { fixture, host, el, browse } = await setup();
        host.multiple.set(multiple);
        host.maxLength.set(limit);
        host.model.set({
          files: Array.from({ length: count }, (_, index) => file(`${index}.txt`)),
        });
        await fixture.whenStable();

        expect(browse.disabled).toBe(true);
        await document.fonts.ready;
        expect((await axe.run(el)).violations).toEqual([]);
      },
    );

    it('reacts to changes of the schema limit without removing existing files', async () => {
      const { fixture, host, el, zone, browse, input, fileDrop, hints } = await setup();
      const [a, b, c, d] = ['a.txt', 'b.txt', 'c.txt', 'd.txt'].map((name) => file(name));
      expect(hints()).toEqual(['2 files max']);
      drop(zone, [a, b]);
      await fixture.whenStable();
      expect(browse.disabled).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.maxLength.set(1);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b]);
      expect(host.uploadForm.files().invalid()).toBe(true);
      expect(browse.disabled).toBe(true);
      expect(fileDrop.disabled()).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.maxLength.set(3);
      await fixture.whenStable();
      expect(host.uploadForm.files().invalid()).toBe(false);
      expect(browse.disabled).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual(['3 files max']);
      expect(el.querySelector('.dc-file-upload__main-hint--desktop')).not.toBeNull();
      paste(zone, [c]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b, c]);
      expect(browse.disabled).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.maxLength.set(undefined);
      await fixture.whenStable();
      expect(browse.disabled).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual([]);
      pick(input, [d]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b, c, d]);
      expect(host.rejections()).toEqual([]);
      expect(browse.disabled).toBe(false);
    });

    it('updates the full state when switching between multiple and single mode', async () => {
      const { fixture, host, zone, browse, input, fileDrop, hints } = await setup();
      host.maxLength.set(1);
      const [a, b] = [file('a.txt'), file('b.txt')];
      host.model.set({ files: [a] });
      await fixture.whenStable();
      expect(browse.disabled).toBe(true);

      host.multiple.set(false);
      await fixture.whenStable();
      expect(browse.disabled).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual([]);
      drop(zone, [b]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([b]);

      host.multiple.set(true);
      await fixture.whenStable();
      expect(browse.disabled).toBe(true);
      expect(input.disabled).toBe(true);
      expect(fileDrop.disabled()).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.multiple.set(false);
      host.maxLength.set(0);
      await fixture.whenStable();
      expect(host.model().files).toEqual([b]);
      expect(browse.disabled).toBe(true);
      expect(fileDrop.disabled()).toBe(true);
      expect(hints()).toEqual(['File limit reached']);
    });

    it('rejects files not matching accept', async () => {
      const { fixture, host, zone, names, errors, rejectionMeta } = await setup();
      host.accept.set('image/*');
      await fixture.whenStable();
      const a = file('a.txt');
      drop(zone, [a]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([]);
      expect(host.rejections()).toEqual([{ file: a, reason: 'accept' }]);
      expect(names()).toEqual(['a.txt']);
      expect(rejectionMeta()).toEqual([expect.stringContaining('File format not accepted')]);
      expect(errors()).toEqual(['At least one file is required']);
    });

    it('replaces the file in single mode', async () => {
      const { fixture, host, zone } = await setup();
      host.multiple.set(false);
      await fixture.whenStable();
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(zone, [a]);
      drop(zone, [b]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([b]);
    });

    it('keeps the current file and its status when it is selected again in single mode', async () => {
      const { fixture, host, el, zone } = await setup();
      host.multiple.set(false);
      await fixture.whenStable();
      const a = file('a.txt');
      drop(zone, [a]);
      host.status.set(new Map([[a, { done: true }]]));
      await fixture.whenStable();

      const copy = new File(['content'], a.name, { type: a.type, lastModified: a.lastModified });
      drop(zone, [copy]);
      await fixture.whenStable();

      expect(host.model().files).toHaveLength(1);
      expect(host.model().files[0]).toBe(a);
      expect(el.querySelector('.dc-file-upload-item.dc-status--success')).not.toBeNull();
    });

    it('is neither invalid nor showing rejections once reset after a successful upload', async () => {
      const { fixture, host, zone, names, errors, rejectionMeta } = await setup();
      host.maxLength.set(1);
      await fixture.whenStable();
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(zone, [a, b]);
      await fixture.whenStable();
      expect(rejectionMeta()).toHaveLength(1);

      // The app moves the uploaded file to its own list and resets the field.
      host.uploadForm.files().reset([]);
      await fixture.whenStable();

      expect(host.uploadForm.files().touched()).toBe(false);
      expect(names()).toEqual([]);
      expect(rejectionMeta()).toEqual([]);
      expect(errors()).toEqual([]);
    });

    describe('including a rejected file', () => {
      const setupWithRejection = async () => {
        const context = await setup();
        const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
        drop(context.zone, [a, b, c]);
        await context.fixture.whenStable();
        const includeButton = () =>
          context.el.querySelector<HTMLButtonElement>(
            'dc-file-upload-item[rejected] .dc-file-upload-item__action[aria-label^="Include"]',
          );
        const removeSelected = async (index: number) => {
          context.el
            .querySelectorAll<HTMLButtonElement>(
              'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
            )
            [index].click();
          await context.fixture.whenStable();
        };
        return { ...context, a, b, c, includeButton, removeSelected };
      };

      it('offers it once a slot is free and moves the file into the selection', async () => {
        const { fixture, host, zone, c, a, includeButton, removeSelected, rejectionMeta } =
          await setupWithRejection();
        expect(includeButton()).toBeNull();

        await removeSelected(1);
        expect(rejectionMeta()).toHaveLength(1);
        expect(includeButton()?.getAttribute('aria-label')).toBe('Include c.txt');

        includeButton()!.click();
        await fixture.whenStable();

        expect(host.model().files).toEqual([a, c]);
        expect(rejectionMeta()).toEqual([]);
        expect(document.activeElement).toBe(zone);
      });

      it('keeps the other rejections', async () => {
        const { fixture, host, el, zone, rejectionMeta } = await setup();
        host.accept.set('.txt');
        await fixture.whenStable();
        const [a, b, c, d] = [file('a.txt'), file('b.txt'), file('c.txt'), file('d.pdf')];
        drop(zone, [a, b, c, d]);
        await fixture.whenStable();
        expect(rejectionMeta()).toHaveLength(2);

        el.querySelectorAll<HTMLButtonElement>(
          'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
        )[1].click();
        await fixture.whenStable();
        // Only c.txt (file limit) can be included, not d.pdf (format).
        const includeButtons = el.querySelectorAll<HTMLButtonElement>(
          '.dc-file-upload-item__action[aria-label^="Include"]',
        );
        expect(includeButtons).toHaveLength(1);
        includeButtons[0].click();
        await fixture.whenStable();

        expect(host.model().files).toEqual([a, c]);
        expect(rejectionMeta()).toEqual([expect.stringContaining('format')]);
      });

      it('is not offered when the file no longer matches the current constraints', async () => {
        const { fixture, host, includeButton, removeSelected } = await setupWithRejection();
        await removeSelected(1);
        expect(includeButton()).not.toBeNull();

        host.accept.set('image/*');
        await fixture.whenStable();
        expect(includeButton()).toBeNull();
      });

      it('updates the displayed reason when the constraints change', async () => {
        const { fixture, host, el, zone, rejectionMeta } = await setup();
        const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
        drop(zone, [a, b, c]);
        await fixture.whenStable();
        expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 2 files reached')]);

        host.accept.set('.pdf');
        await fixture.whenStable();
        expect(rejectionMeta()).toEqual([expect.stringContaining('File format not accepted')]);

        host.accept.set('');
        el.querySelectorAll<HTMLButtonElement>(
          'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
        )[1].click();
        await fixture.whenStable();
        expect(rejectionMeta()).toEqual([expect.stringContaining('Can be included')]);
        expect(el.querySelector('dc-file-upload-item[rejected]')!.classList).not.toContain(
          'dc-status--danger',
        );
      });

      it('is offered for a format rejection once accept is relaxed', async () => {
        const { fixture, host, zone, el, rejectionMeta } = await setup();
        host.accept.set('.txt');
        await fixture.whenStable();
        const pdf = file('a.pdf');
        drop(zone, [pdf]);
        await fixture.whenStable();
        const includeButton = () =>
          el.querySelector<HTMLButtonElement>(
            'dc-file-upload-item[rejected] .dc-file-upload-item__action[aria-label^="Include"]',
          );
        expect(includeButton()).toBeNull();

        host.accept.set('.txt,.pdf');
        await fixture.whenStable();
        includeButton()!.click();
        await fixture.whenStable();

        expect(host.model().files).toEqual([pdf]);
        expect(rejectionMeta()).toEqual([]);
      });

      it('is offered in single mode only once the selected file is removed', async () => {
        const { fixture, host, zone, el, rejectionMeta } = await setup();
        host.multiple.set(false);
        await fixture.whenStable();
        const [a, b] = [file('a.txt'), file('b.txt')];
        drop(zone, [a, b]);
        await fixture.whenStable();
        const includeButton = () =>
          el.querySelector<HTMLButtonElement>(
            'dc-file-upload-item[rejected] .dc-file-upload-item__action[aria-label^="Include"]',
          );
        expect(rejectionMeta()).toHaveLength(1);
        // A file is selected: including b.txt would replace it, which is not an inclusion.
        expect(includeButton()).toBeNull();

        el.querySelector<HTMLButtonElement>(
          'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
        )!.click();
        await fixture.whenStable();
        includeButton()!.click();
        await fixture.whenStable();

        expect(host.model().files).toEqual([b]);
        expect(rejectionMeta()).toEqual([]);
      });
    });

    it('removes a file and moves focus to the zone after rendering', async () => {
      const { fixture, host, el, zone, browse, input, fileDrop, names, hints } = await setup();
      drop(zone, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();
      expect(browse.disabled).toBe(true);
      expect(input.disabled).toBe(true);
      expect(fileDrop.disabled()).toBe(true);
      const focus = vi.spyOn(zone, 'focus');

      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      expect(focus).not.toHaveBeenCalled();
      await fixture.whenStable();

      expect(names()).toEqual(['b.txt']);
      expect(host.model().files.map((f) => f.name)).toEqual(['b.txt']);
      expect(browse.disabled).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual(['2 files max']);
      expect(el.querySelector('.dc-file-upload__main-hint--desktop')).not.toBeNull();
      expect(focus).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(zone);
    });

    it.each([true, false])(
      'still removes files at limit zero and focuses the zone (multiple=%s)',
      async (multiple) => {
        const { fixture, host, el, zone, browse, input, fileDrop, names, hints } = await setup();
        host.multiple.set(multiple);
        host.model.set({ files: [file('a.txt')] });
        host.maxLength.set(0);
        await fixture.whenStable();
        const focus = vi.spyOn(zone, 'focus');
        const remove = el.querySelector<HTMLButtonElement>(
          '.dc-file-upload-item__action[aria-label^="Remove"]',
        )!;
        expect(remove.disabled).toBe(false);
        expect(browse.disabled).toBe(true);

        remove.click();
        expect(focus).not.toHaveBeenCalled();
        await fixture.whenStable();

        expect(host.model().files).toEqual([]);
        expect(names()).toEqual([]);
        expect(host.uploadForm.files().touched()).toBe(true);
        expect(browse.disabled).toBe(true);
        expect(input.disabled).toBe(true);
        expect(fileDrop.disabled()).toBe(true);
        expect(hints()).toEqual(['File limit reached']);
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')).toBeNull();
        expect(focus).toHaveBeenCalledOnce();
        expect(document.activeElement).toBe(zone);
      },
    );

    it('focuses the zone after each removal, even while the limit is still reached', async () => {
      const { fixture, host, el, zone, browse, names } = await setup();
      host.maxLength.set(1);
      host.model.set({ files: [file('a.txt'), file('b.txt')] });
      await fixture.whenStable();
      const focus = vi.spyOn(zone, 'focus');

      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();
      expect(names()).toEqual(['b.txt']);
      expect(browse.disabled).toBe(true);
      expect(focus).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(zone);

      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();
      expect(names()).toEqual([]);
      expect(focus).toHaveBeenCalledTimes(2);
      expect(document.activeElement).toBe(zone);
    });

    it('focuses the zone even if the limit becomes zero before the removal renders', async () => {
      const { fixture, host, el, zone, browse } = await setup();
      drop(zone, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();

      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      host.maxLength.set(0);
      await fixture.whenStable();

      expect(host.model().files.map((f) => f.name)).toEqual(['b.txt']);
      expect(browse.disabled).toBe(true);
      expect(document.activeElement).toBe(zone);
    });

    it('focuses the zone when dismissing a rejection', async () => {
      const { fixture, el, zone, rejectionMeta } = await setup();
      drop(zone, [file('a.txt'), file('b.txt'), file('c.txt')]);
      await fixture.whenStable();
      expect(rejectionMeta()).toHaveLength(1);

      el.querySelector<HTMLButtonElement>(
        'dc-file-upload-item[rejected] .dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();

      expect(rejectionMeta()).toEqual([]);
      expect(document.activeElement).toBe(zone);
    });

    it('shows form errors once touched', async () => {
      const { fixture, host, el, zone, errors } = await setup();
      expect(errors()).toEqual([]);

      drop(zone, [file('a.txt')]);
      await fixture.whenStable();
      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();

      expect(host.uploadForm.files().touched()).toBe(true);
      expect(errors()).toEqual(['At least one file is required']);
      expect(el.querySelector('dc-file-upload')!.classList).toContain('dc-file-upload--invalid');
      expect(el.querySelector('.dc-file-upload__label--required')).not.toBeNull();
    });

    it('does not mark the field as touched when the file dialog opens', async () => {
      const { fixture, host, el } = await setup();
      const button = el.querySelector<HTMLButtonElement>('button')!;
      const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
      vi.spyOn(input, 'click').mockImplementation(() => undefined); // Do not open a native dialog.

      button.focus();
      button.click();
      // Opening the dialog blurs the window: focusout without relatedTarget.
      button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      await fixture.whenStable();
      expect(host.uploadForm.files().touched()).toBe(false);

      // Dialog cancelled, then focus really leaves the component.
      input.dispatchEvent(new Event('cancel'));
      button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      await fixture.whenStable();
      expect(host.uploadForm.files().touched()).toBe(true);
    });

    it('displays the status pushed by the app', async () => {
      const { fixture, host, el, zone } = await setup();
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(zone, [a, b]);
      await fixture.whenStable();

      host.status.set(
        new Map([
          [a, { progress: 40 }],
          [b, { error: 'Server error' }],
        ]),
      );
      await fixture.whenStable();
      expect(el.querySelectorAll('mat-progress-bar').length).toBe(1);
      expect(
        el.querySelector('.dc-file-upload-item.dc-status--danger .dc-file-upload-item__meta')
          ?.textContent,
      ).toContain('Server error');

      host.status.set(new Map([[a, { progress: 100, done: true }]]));
      await fixture.whenStable();
      expect(el.querySelectorAll('mat-progress-bar').length).toBe(0);
      // Metadata also contains the icon ligature (`check`) and the file size.
      expect(
        el.querySelector('.dc-file-upload-item.dc-status--success .dc-file-upload-item__meta')
          ?.textContent,
      ).toContain('Uploaded');
    });

    it('shows an indeterminate bar when uploading without progress', async () => {
      const { fixture, host, el, zone } = await setup();
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(zone, [a, b]);
      await fixture.whenStable();

      host.status.set(
        new Map([
          [a, { uploading: true }],
          [b, { uploading: true, progress: 30 }],
        ]),
      );
      await fixture.whenStable();
      const modes = Array.from(el.querySelectorAll('mat-progress-bar')).map((bar) =>
        bar.getAttribute('mode'),
      );
      expect(modes).toEqual(['indeterminate', 'determinate']);
    });

    it('prevents removing files being uploaded or uploaded, but not failed ones', async () => {
      const { fixture, host, el, zone } = await setup();
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(zone, [a, b]);
      await fixture.whenStable();
      const removable = () =>
        Array.from(el.querySelectorAll('.dc-file-upload-item')).map(
          (item) => !!item.querySelector('.dc-file-upload-item__action[aria-label^="Remove"]'),
        );

      host.status.set(
        new Map([
          [a, { uploading: true }],
          [b, { progress: 50 }],
        ]),
      );
      await fixture.whenStable();
      expect(removable()).toEqual([false, false]);

      host.status.set(
        new Map([
          [a, { error: 'Server error' }],
          [b, { progress: 100, done: true }],
        ]),
      );
      await fixture.whenStable();
      expect(removable()).toEqual([true, false]);

      host.status.set(new Map([[b, { done: true, error: 'Server error' }]]));
      await fixture.whenStable();
      expect(removable()).toEqual([true, true]);
    });

    it('updates labels when the intl signal changes', async () => {
      const { fixture, host, el, hints } = await setup();
      const intl = TestBed.inject(DC_FILE_UPLOAD_INTL);
      intl.update((labels) => ({ ...labels, browse: 'Parcourir' }));
      await fixture.whenStable();
      expect(textWithoutIcons(el.querySelector('button'))).toBe('Parcourir');

      host.accept.set('image/*');
      intl.update((labels) => ({ ...labels, maxFiles: (max) => `${max} fichiers maximum` }));
      await fixture.whenStable();
      expect(hints()).toEqual([expect.stringContaining('Accepted formats:'), '2 fichiers maximum']);

      host.model.set({ files: [file('a.png', 'image/png'), file('b.png', 'image/png')] });
      await fixture.whenStable();
      expect(hints()).toEqual([expect.stringContaining('Accepted formats:'), 'File limit reached']);

      intl.update((labels) => ({ ...labels, maxFilesReached: 'Limite atteinte' }));
      await fixture.whenStable();
      expect(hints()).toEqual([expect.stringContaining('Accepted formats:'), 'Limite atteinte']);
    });
  });

  describe('accessible feedback', () => {
    const setup = async () => {
      const fixture = TestBed.createComponent(DcFileUpload);
      fixture.componentRef.setInput('label', 'Attachments');
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const zone = el.querySelector<HTMLElement>('.dc-file-upload__zone')!;
      const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
      const describedIds = () => zone.getAttribute('aria-describedby')!.split(' ');
      const hintId = el.querySelector<HTMLElement>('.dc-file-upload__constraint-hint')!.id;
      const errorId = el.querySelector<HTMLElement>('.dc-file-upload__errors')!.id;
      return {
        fixture,
        upload: fixture.componentInstance,
        el,
        zone,
        input,
        announce,
        describedIds,
        hintId,
        errorId,
      };
    };

    describe('readonly selection summary', () => {
      it.each([
        { count: 0, text: 'No files selected' },
        { count: 1, text: '1 file selected' },
        { count: 3, text: '3 files selected' },
      ])('shows "$text" without a label or constraints', async ({ count, text }) => {
        const { fixture, upload, el, zone, input, announce } = await setup();
        fixture.componentRef.setInput('label', undefined);
        fixture.componentRef.setInput('readonly', true);
        upload.value.set(Array.from({ length: count }, (_, index) => file(`${index}.txt`)));
        await fixture.whenStable();

        const summary = el.querySelector<HTMLElement>('.dc-file-upload__selection-hint')!;
        expect(summary.textContent?.trim()).toBe(text);
        expect(summary.closest('[aria-live]')).toBeNull();
        expect(el.querySelector('.dc-file-upload__constraint-hint')?.textContent?.trim()).toBe('');
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')).toBeNull();
        expect(zone.querySelector('button')).toBeNull();
        expect(el.querySelector('.dc-file-upload-item__action[aria-label^="Remove"]')).toBeNull();
        expect(input.disabled).toBe(true);
        expect(announce).not.toHaveBeenCalled();
        await document.fonts.ready;
        expect((await axe.run(el)).violations).toEqual([]);
      });

      it('updates the summary when the value changes externally', async () => {
        const { fixture, upload, el, announce } = await setup();
        fixture.componentRef.setInput('readonly', true);
        const summaryText = () =>
          el.querySelector('.dc-file-upload__selection-hint')?.textContent?.trim();
        const a = file('a.txt');
        upload.value.set([a, file('b.txt')]);
        await fixture.whenStable();
        expect(summaryText()).toBe('2 files selected');

        upload.value.set([a]);
        await fixture.whenStable();
        expect(summaryText()).toBe('1 file selected');

        upload.value.set([]);
        await fixture.whenStable();
        expect(summaryText()).toBe('No files selected');
        expect(announce).not.toHaveBeenCalled();
      });

      it('keeps the summary alongside constraints even when the file limit is reached', async () => {
        const { fixture, upload, el } = await setup();
        fixture.componentRef.setInput('readonly', true);
        fixture.componentRef.setInput('accept', '.txt');
        fixture.componentRef.setInput('maxFileSize', 100);
        fixture.componentRef.setInput('maxLength', 1);
        upload.value.set([file('a.txt')]);
        await fixture.whenStable();

        expect(el.querySelector('.dc-file-upload__selection-hint')?.textContent?.trim()).toBe(
          '1 file selected',
        );
        const hints = el.querySelector('.dc-file-upload__constraint-hint')?.textContent;
        expect(hints).toContain('Accepted formats:');
        expect(hints).toContain('Max');
        expect(hints).toContain('File limit reached');
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')).toBeNull();
      });

      it('updates the summary when its translation changes', async () => {
        const { fixture, upload, el } = await setup();
        fixture.componentRef.setInput('readonly', true);
        upload.value.set([file('a.txt'), file('b.txt')]);
        await fixture.whenStable();
        TestBed.inject(DC_FILE_UPLOAD_INTL).update((labels) => ({
          ...labels,
          filesSelectedHint: (count) => `${count} fichiers sélectionnés`,
        }));
        await fixture.whenStable();

        expect(el.querySelector('.dc-file-upload__selection-hint')?.textContent?.trim()).toBe(
          '2 fichiers sélectionnés',
        );
      });

      it('restores the interactive hint when readonly is turned off', async () => {
        const { fixture, el, zone, input } = await setup();
        fixture.componentRef.setInput('readonly', true);
        await fixture.whenStable();
        expect(el.querySelector('.dc-file-upload__selection-hint')).not.toBeNull();

        fixture.componentRef.setInput('readonly', false);
        await fixture.whenStable();
        expect(el.querySelector('.dc-file-upload__selection-hint')).toBeNull();
        expect(el.querySelector('.dc-file-upload__main-hint--desktop')?.textContent?.trim()).toBe(
          'Drag and drop files here',
        );
        expect(zone.querySelector<HTMLButtonElement>('button')!.disabled).toBe(false);
        expect(input.disabled).toBe(false);
      });
    });

    const selections = [
      {
        name: 'drop',
        select: (zone: HTMLElement, _input: HTMLInputElement, files: File[]) => drop(zone, files),
      },
      {
        name: 'paste',
        select: (zone: HTMLElement, _input: HTMLInputElement, files: File[]) => paste(zone, files),
      },
      {
        name: 'picker',
        select: (_zone: HTMLElement, input: HTMLInputElement, files: File[]) => pick(input, files),
      },
    ];

    it.each(selections)('announces accepted files once after a $name', async ({ select }) => {
      const { fixture, zone, input, announce } = await setup();
      select(zone, input, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();

      expect(announce).toHaveBeenCalledExactlyOnceWith('2 files added', 'polite');
    });

    it.each(selections)(
      'announces every rejection even when no file is added by a $name',
      async ({ select }) => {
        const { fixture, upload, zone, input, announce, describedIds, hintId } = await setup();
        fixture.componentRef.setInput('accept', 'image/*');
        await fixture.whenStable();
        select(zone, input, [file('a.txt'), file('b.pdf', 'application/pdf')]);
        await fixture.whenStable();

        expect(upload.value()).toEqual([]);
        expect(announce).toHaveBeenCalledExactlyOnceWith(
          'a.txt: File format not accepted. b.pdf: File format not accepted',
          'polite',
        );
        expect(describedIds()).toEqual([hintId]);
      },
    );

    it('combines additions and different rejections into a single announcement', async () => {
      const { fixture, upload, zone, announce } = await setup();
      fixture.componentRef.setInput('accept', 'image/*');
      fixture.componentRef.setInput('maxLength', 1);
      await fixture.whenStable();
      const a = file('a.png', 'image/png');
      drop(zone, [a, file('b.txt'), file('c.png', 'image/png')]);
      await fixture.whenStable();

      expect(upload.value()).toEqual([a]);
      expect(announce).toHaveBeenCalledExactlyOnceWith(
        '1 file added. b.txt: File format not accepted. c.png: Limit of 1 file reached',
        'polite',
      );
    });

    it('uses the localized rejection messages, including the size constraint', async () => {
      const { fixture, zone, announce } = await setup();
      fixture.componentRef.setInput('maxFileSize', 0);
      TestBed.inject(DC_FILE_UPLOAD_INTL).update((labels) => ({
        ...labels,
        rejectedMaxFileSize: (size) => `Trop volumineux (max ${size})`,
      }));
      await fixture.whenStable();
      drop(zone, [file('a.txt')]);
      await fixture.whenStable();

      expect(announce).toHaveBeenCalledExactlyOnceWith(
        'a.txt: Trop volumineux (max 0 byte)',
        'polite',
      );
    });

    it('announces the same rejected file again on each selection', async () => {
      const { fixture, zone, announce } = await setup();
      fixture.componentRef.setInput('accept', 'image/*');
      await fixture.whenStable();
      const rejected = file('a.txt');
      drop(zone, [rejected]);
      await fixture.whenStable();
      drop(zone, [rejected]);
      await fixture.whenStable();

      expect(announce.mock.calls).toEqual([
        ['a.txt: File format not accepted', 'polite'],
        ['a.txt: File format not accepted', 'polite'],
      ]);
    });

    it('does not announce a silently ignored duplicate', async () => {
      const { fixture, upload, zone, announce } = await setup();
      const a = file('a.txt');
      upload.value.set([a]);
      await fixture.whenStable();
      drop(zone, [a]);
      await fixture.whenStable();

      expect(upload.value()).toEqual([a]);
      expect(announce).not.toHaveBeenCalled();
    });

    it.each(['maxLength', 'disabled', 'readonly'] as const)(
      'does not announce additions blocked by %s',
      async (constraint) => {
        const { fixture, zone, input, announce } = await setup();
        fixture.componentRef.setInput(constraint, constraint === 'maxLength' ? 0 : true);
        await fixture.whenStable();
        drop(zone, [file('a.txt')]);
        paste(zone, [file('b.txt')]);
        pick(input, [file('c.txt')]);
        await fixture.whenStable();

        expect(announce).not.toHaveBeenCalled();
      },
    );

    it('describes only visible form errors with a message', async () => {
      const { fixture, el, describedIds, hintId, errorId } = await setup();
      fixture.componentRef.setInput('invalid', true);
      fixture.componentRef.setInput('errors', [{ kind: 'required', message: 'Add a file' }]);
      await fixture.whenStable();
      expect(describedIds()).toEqual([hintId]);

      fixture.componentRef.setInput('touched', true);
      await fixture.whenStable();
      expect(describedIds()).toEqual([hintId, errorId]);
      expect(el.querySelector('.dc-file-upload__errors')?.textContent).toContain('Add a file');

      fixture.componentRef.setInput('errors', [{ kind: 'required' }]);
      await fixture.whenStable();
      expect(describedIds()).toEqual([hintId]);

      fixture.componentRef.setInput('invalid', false);
      fixture.componentRef.setInput('errors', [{ kind: 'required', message: 'Add a file' }]);
      await fixture.whenStable();
      expect(describedIds()).toEqual([hintId]);
    });
  });

  describe('selected files and changing constraints', () => {
    it('flags selected files that no longer match accept, until it matches again', async () => {
      const fixture = TestBed.createComponent(SignalFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const host = fixture.componentInstance;
      const meta = () =>
        Array.from(
          el.querySelectorAll('dc-file-upload-item:not([rejected]) .dc-file-upload-item__meta'),
        ).map((n) => n.textContent?.trim());
      const a = file('a.txt');
      drop(el.querySelector<HTMLElement>('.dc-file-upload__zone')!, [a]);
      await fixture.whenStable();
      expect(meta()).toEqual([expect.not.stringContaining('File format not accepted')]);

      host.accept.set('.pdf');
      await fixture.whenStable();
      expect(host.model().files).toEqual([a]);
      expect(meta()).toEqual([expect.stringContaining('File format not accepted')]);
      expect(el.querySelector('dc-file-upload-item:not([rejected])')!.classList).toContain(
        'dc-status--danger',
      );

      host.accept.set('');
      await fixture.whenStable();
      expect(meta()).toEqual([expect.not.stringContaining('File format not accepted')]);
    });

    it('shows the constraint error instead of an upload error or an empty status', async () => {
      const fixture = TestBed.createComponent(SignalFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const host = fixture.componentInstance;
      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(el.querySelector<HTMLElement>('.dc-file-upload__zone')!, [a, b]);
      host.status.set(
        new Map([
          [a, { error: 'Server error' }],
          [b, {}],
        ]),
      );
      host.accept.set('.pdf');
      await fixture.whenStable();

      const items = Array.from(el.querySelectorAll('dc-file-upload-item:not([rejected])'));
      expect(items.map((item) => item.textContent)).toEqual([
        expect.stringContaining('File format not accepted'),
        expect.stringContaining('File format not accepted'),
      ]);
      expect(items[0].textContent).not.toContain('Server error');

      host.accept.set('');
      await fixture.whenStable();
      expect(items[0].textContent).toContain('Server error');
    });

    it("gives precedence to the app's upload status", async () => {
      const fixture = TestBed.createComponent(SignalFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const host = fixture.componentInstance;
      const a = file('a.txt');
      drop(el.querySelector<HTMLElement>('.dc-file-upload__zone')!, [a]);
      host.status.set(new Map([[a, { done: true }]]));
      host.accept.set('.pdf');
      await fixture.whenStable();

      const item = el.querySelector('dc-file-upload-item:not([rejected])')!;
      expect(item.textContent).toContain('Uploaded');
      expect(item.textContent).not.toContain('File format not accepted');
    });
  });

  describe('with ReactiveForms', () => {
    it('keeps rejections after its own updates and clears them on an external reset', async () => {
      const fixture = TestBed.createComponent(LimitedReactiveFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const { control } = fixture.componentInstance;
      const rejected = () => el.querySelectorAll('.dc-file-upload-item.dc-status--danger').length;

      const [a, b] = [file('a.txt'), file('b.txt')];
      drop(el.querySelector<HTMLElement>('.dc-file-upload__zone')!, [a, b]);
      await fixture.whenStable();
      expect(control.value).toEqual([a]);
      expect(rejected()).toBe(1);

      control.reset([]);
      await fixture.whenStable();
      expect(rejected()).toBe(0);
    });

    it('syncs the value both ways and follows the disabled state', async () => {
      const fixture = TestBed.createComponent(ReactiveFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const { control } = fixture.componentInstance;

      const a = file('a.txt');
      drop(el.querySelector<HTMLElement>('.dc-file-upload__zone')!, [a]);
      await fixture.whenStable();
      expect(control.value).toEqual([a]);

      const b = file('b.txt');
      control.setValue([b]);
      await fixture.whenStable();
      expect(el.querySelector('.dc-file-upload-item__name')?.textContent?.trim()).toBe('b.txt');

      control.disable();
      await fixture.whenStable();
      expect(el.querySelector<HTMLButtonElement>('button')!.disabled).toBe(true);
      expect(el.querySelector('.dc-file-upload-item__action[aria-label^="Remove"]')).toBeNull();
    });
  });
});
