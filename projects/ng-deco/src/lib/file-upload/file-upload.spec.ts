import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField, maxLength, readonly } from '@angular/forms/signals';
import { MatIconRegistry } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { DcFileDrop } from '../file';
import { DC_FILE_UPLOAD_INTL, DC_INTL_CONFIG_EN } from '../intl';
import axe from 'axe-core';
import { DcFileUpload } from './file-upload';
import type {
  DcFileUploadRejection,
  DcFileUploadStatusMap,
  DcFileUploadFileInfo,
} from './file-upload-types';
import { dcValidateFileUploadRequired } from './file-upload-validators';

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

/** Whether a button is unavailable: natively disabled, or focusable with `aria-disabled`. */
const isUnavailable = (button: HTMLButtonElement): boolean =>
  button.disabled || button.getAttribute('aria-disabled') === 'true';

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
      [fileStatusMap]="status()"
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
    dcValidateFileUploadRequired(path.files, { message: 'At least one file is required' });
    maxLength(path.files, () => this.maxLength());
  });
}

@Component({
  imports: [DcFileUpload, FormField],
  template: `
    <dc-file-upload label="Attachments" [formField]="uploadForm.files" [(uploaded)]="uploaded" />
  `,
})
class UploadedListHost {
  readonly isDisabled = signal(false);
  readonly isReadonly = signal(false);
  readonly uploaded = signal<DcFileUploadFileInfo[]>([]);
  readonly model = signal<{ files: File[] }>({ files: [] });
  readonly uploadForm = form(this.model, (path) => {
    maxLength(path.files, 1);
    disabled(path.files, { when: () => this.isDisabled() });
    readonly(path.files, { when: () => this.isReadonly() });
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

@Component({
  imports: [DcFileUpload, ReactiveFormsModule],
  template: `<dc-file-upload [formControl]="control" accept=".pdf" />`,
})
class AcceptReactiveFormsHost {
  readonly control = new FormControl<File[]>([], { nonNullable: true });
}

@Component({
  imports: [DcFileUpload, ReactiveFormsModule],
  template: `<dc-file-upload [formControl]="control" accept=".pdf" />`,
})
class NullableReactiveFormsHost {
  readonly control = new FormControl<File[] | null>([]);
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

        expect(isUnavailable(browse)).toBe(true);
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

      expect(isUnavailable(browse)).toBe(true);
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
      expect(isUnavailable(browse)).toBe(false);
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

        expect(isUnavailable(browse)).toBe(true);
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

        expect(isUnavailable(browse)).toBe(false);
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
        expect(isUnavailable(browse)).toBe(false);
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

        expect(isUnavailable(browse)).toBe(true);
        await document.fonts.ready;
        expect((await axe.run(el)).violations).toEqual([]);
      },
    );

    it('moves extra files to the rejections when the schema limit is lowered', async () => {
      const { fixture, host, el, zone, browse, input, fileDrop, hints, rejectionMeta } =
        await setup();
      const [a, b, c, d] = ['a.txt', 'b.txt', 'c.txt', 'd.txt'].map((name) => file(name));
      expect(hints()).toEqual(['2 files max']);
      drop(zone, [a, b]);
      await fixture.whenStable();
      expect(isUnavailable(browse)).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.maxLength.set(1);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a]);
      expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 1 file reached')]);
      expect(host.uploadForm.files().invalid()).toBe(false);
      expect(isUnavailable(browse)).toBe(true);
      expect(fileDrop.disabled()).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.maxLength.set(3);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b]);
      expect(rejectionMeta()).toEqual([]);
      expect(isUnavailable(browse)).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual(['3 files max']);
      expect(el.querySelector('.dc-file-upload__main-hint--desktop')).not.toBeNull();
      paste(zone, [c]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b, c]);
      expect(isUnavailable(browse)).toBe(true);
      expect(hints()).toEqual(['File limit reached']);

      host.maxLength.set(undefined);
      await fixture.whenStable();
      expect(isUnavailable(browse)).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual([]);
      pick(input, [d]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b, c, d]);
      expect(host.rejections()).toEqual([]);
      expect(isUnavailable(browse)).toBe(false);
    });

    it('updates the full state when switching between multiple and single mode', async () => {
      const { fixture, host, zone, browse, input, fileDrop, hints, rejectionMeta } = await setup();
      host.maxLength.set(1);
      const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
      host.model.set({ files: [a] });
      await fixture.whenStable();
      expect(isUnavailable(browse)).toBe(true);

      host.multiple.set(false);
      await fixture.whenStable();
      expect(isUnavailable(browse)).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual([]);
      drop(zone, [b]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([b]);

      host.multiple.set(true);
      host.maxLength.set(undefined);
      await fixture.whenStable();
      drop(zone, [c]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([b, c]);

      host.multiple.set(false);
      await fixture.whenStable();
      expect(host.model().files).toEqual([b]);
      expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 1 file reached')]);

      host.maxLength.set(0);
      await fixture.whenStable();
      expect(host.model().files).toEqual([]);
      expect(rejectionMeta()).toHaveLength(2);
      expect(isUnavailable(browse)).toBe(true);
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

    it('keeps the current file in single mode when no incoming file is valid', async () => {
      const { fixture, host, zone, rejectionMeta } = await setup();
      host.multiple.set(false);
      host.accept.set('image/*');
      await fixture.whenStable();
      const [a, b] = [file('a.png', 'image/png'), file('b.txt')];
      drop(zone, [a]);
      await fixture.whenStable();
      drop(zone, [b]);
      await fixture.whenStable();

      expect(host.model().files).toEqual([a]);
      expect(host.rejections()).toEqual([{ file: b, reason: 'accept' }]);
      expect(rejectionMeta()).toEqual([expect.stringContaining('File format not accepted')]);
    });

    it('keeps the current file in single mode when a constraint change lets a rejected file fit', async () => {
      const { fixture, host, zone, names, rejectionMeta } = await setup();
      host.multiple.set(false);
      host.accept.set('.pdf');
      await fixture.whenStable();
      drop(zone, [file('a.pdf', 'application/pdf')]);
      await fixture.whenStable();
      drop(zone, [file('b.txt')]);
      await fixture.whenStable();
      expect(names()).toEqual(['a.pdf', 'b.txt']);

      host.accept.set('');
      await fixture.whenStable();
      expect(host.model().files.map(({ name }) => name)).toEqual(['a.pdf']);
      expect(names()).toEqual(['a.pdf', 'b.txt']);
      expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 1 file reached')]);
    });

    it('replaces the current file and previous rejections in single mode', async () => {
      const { fixture, host, zone, rejectionMeta } = await setup();
      host.multiple.set(false);
      await fixture.whenStable();
      const [a, b, c, d] = [file('a.txt'), file('b.txt'), file('c.txt'), file('d.txt')];
      drop(zone, [a, b]);
      await fixture.whenStable();
      expect(host.rejections()).toEqual([{ file: b, reason: 'maxFiles' }]);

      drop(zone, [c, d]);
      await fixture.whenStable();
      expect(host.model().files).toEqual([c]);
      expect(host.rejections()).toEqual([{ file: d, reason: 'maxFiles' }]);
      expect(rejectionMeta()).toHaveLength(1);
    });

    it('keeps the current file and its status when it is selected again in single mode', async () => {
      const { fixture, host, el, zone } = await setup();
      host.multiple.set(false);
      await fixture.whenStable();
      const a = file('a.txt');
      drop(zone, [a]);
      host.status.set(new Map([[a, { state: 'done' }]]));
      await fixture.whenStable();

      const copy = new File(['content'], a.name, { type: a.type, lastModified: a.lastModified });
      drop(zone, [copy]);
      await fixture.whenStable();

      expect(host.model().files).toHaveLength(1);
      expect(host.model().files[0]).toBe(a);
      expect(el.querySelector('.dc-file-upload-item.dc-status--success')).not.toBeNull();
    });

    it('updates the value before emitting rejected and touch for a selection', async () => {
      const { fixture, host, zone, upload } = await setup();
      host.accept.set('.pdf');
      await fixture.whenStable();
      const seen: Record<string, string[]> = {};
      const names = () =>
        host.uploadForm
          .files()
          .value()
          .map(({ name }) => name);
      upload.rejected.subscribe(() => (seen['rejected'] = names()));
      upload.touch.subscribe(() => (seen['touch'] = names()));

      drop(zone, [file('a.pdf'), file('b.txt')]);
      expect(seen).toEqual({ rejected: ['a.pdf'], touch: ['a.pdf'] });
    });

    it('updates the value before emitting touch for a removal', async () => {
      const { fixture, host, el, zone, upload } = await setup();
      drop(zone, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();
      let seen: string[] | undefined;
      upload.touch.subscribe(
        () =>
          (seen = host.uploadForm
            .files()
            .value()
            .map(({ name }) => name)),
      );

      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label="Remove a.txt"]',
      )!.click();
      expect(seen).toEqual(['b.txt']);
    });

    it('keeps the browse button focusable and described when the limit is reached', async () => {
      const { fixture, host, zone, browse, input, hints } = await setup();
      host.maxLength.set(1);
      await fixture.whenStable();
      drop(zone, [file('a.txt')]);
      await fixture.whenStable();

      expect(browse.disabled).toBe(false);
      expect(browse.getAttribute('aria-disabled')).toBe('true');
      const hintId = zone.querySelector('.dc-file-upload__constraint-hint')!.id;
      expect(browse.getAttribute('aria-describedby')!.split(' ')).toContain(hintId);
      expect(hints()).toContain('File limit reached');

      browse.focus();
      expect(document.activeElement).toBe(browse);
      const click = vi.spyOn(input, 'click');
      browse.click();
      expect(click).not.toHaveBeenCalled();
      expect(input.disabled).toBe(true);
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

    it('clears the rejections when the app writes back the initial value instance', async () => {
      const { fixture, host, zone, rejectionMeta } = await setup();
      host.accept.set('.pdf');
      await fixture.whenStable();
      const initial = host.model().files;

      // Only rejected files: the file list of the value doesn't change.
      drop(zone, [file('a.txt')]);
      await fixture.whenStable();
      expect(rejectionMeta()).toHaveLength(1);

      host.uploadForm.files().value.set(initial);
      await fixture.whenStable();
      expect(rejectionMeta()).toEqual([]);
    });

    describe('partition', () => {
      const removeSelected = async (
        el: HTMLElement,
        fixture: { whenStable: () => Promise<void> },
        index: number,
      ) => {
        el.querySelectorAll<HTMLButtonElement>(
          'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
        )[index].click();
        await fixture.whenStable();
      };

      it('lets the next valid candidate in when a file is removed', async () => {
        const { fixture, host, el, zone, rejectionMeta } = await setup();
        const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
        drop(zone, [a, b, c]);
        await fixture.whenStable();
        expect(rejectionMeta()).toHaveLength(1);

        await removeSelected(el, fixture, 1);
        expect(host.model().files).toEqual([a, c]);
        expect(rejectionMeta()).toEqual([]);
        expect(document.activeElement).toBe(zone);
      });

      it('skips candidates that do not match the constraints', async () => {
        const { fixture, host, el, zone, rejectionMeta } = await setup();
        host.accept.set('.txt');
        await fixture.whenStable();
        const [a, b, c, d] = [file('a.txt'), file('b.txt'), file('d.pdf'), file('c.txt')];
        drop(zone, [a, b, c, d]);
        await fixture.whenStable();
        expect(rejectionMeta()).toHaveLength(2);

        await removeSelected(el, fixture, 1);
        expect(host.model().files).toEqual([a, d]);
        expect(rejectionMeta()).toEqual([expect.stringContaining('File format not accepted')]);
      });

      it('moves files out of the value and back when accept changes', async () => {
        const { fixture, host, el, zone, rejectionMeta } = await setup();
        const [a, b] = [file('a.txt'), file('b.pdf', 'application/pdf')];
        drop(zone, [a, b]);
        await fixture.whenStable();

        host.accept.set('.pdf');
        await fixture.whenStable();
        expect(host.model().files).toEqual([b]);
        expect(rejectionMeta()).toEqual([expect.stringContaining('File format not accepted')]);
        expect(el.querySelector('dc-file-upload-item[rejected]')!.classList).toContain(
          'dc-status--danger',
        );

        host.accept.set('');
        await fixture.whenStable();
        expect(host.model().files).toEqual([a, b]);
        expect(rejectionMeta()).toEqual([]);
      });

      it('updates the displayed reason when the constraints change', async () => {
        const { fixture, host, zone, rejectionMeta } = await setup();
        const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
        drop(zone, [a, b, c]);
        await fixture.whenStable();
        expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 2 files reached')]);

        host.accept.set('.pdf');
        await fixture.whenStable();
        expect(host.model().files).toEqual([]);
        expect(rejectionMeta()).toEqual(
          Array(3).fill(expect.stringContaining('File format not accepted')),
        );

        host.accept.set('');
        await fixture.whenStable();
        expect(host.model().files).toEqual([a, b]);
        expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 2 files reached')]);
      });

      it('lets the rejected file in once the selected file is removed in single mode', async () => {
        const { fixture, host, el, zone, rejectionMeta } = await setup();
        host.multiple.set(false);
        await fixture.whenStable();
        const [a, b] = [file('a.txt'), file('b.txt')];
        drop(zone, [a, b]);
        await fixture.whenStable();
        expect(rejectionMeta()).toHaveLength(1);

        await removeSelected(el, fixture, 0);
        expect(host.model().files).toEqual([b]);
        expect(rejectionMeta()).toEqual([]);
      });

      it('emits rejected for user selections only, not for constraint changes', async () => {
        const { fixture, host, upload, zone } = await setup();
        const rejected = vi.spyOn(upload.rejected, 'emit');
        const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
        drop(zone, [a, b]);
        await fixture.whenStable();
        expect(rejected).not.toHaveBeenCalled();

        host.maxLength.set(1);
        host.accept.set('.pdf');
        await fixture.whenStable();
        expect(rejected).not.toHaveBeenCalled();

        host.accept.set('');
        host.maxLength.set(undefined);
        await fixture.whenStable();
        drop(zone, [a, c]);
        await fixture.whenStable();
        // a.txt is already listed: only the new file counts, and it is accepted.
        expect(rejected).not.toHaveBeenCalled();
        expect(host.model().files).toEqual([a, b, c]);
      });

      it('ignores a re-selected file already listed, even when rejected', async () => {
        const { fixture, host, zone, rejectionMeta } = await setup();
        host.accept.set('.pdf');
        await fixture.whenStable();
        const a = file('a.txt');
        drop(zone, [a]);
        await fixture.whenStable();
        expect(host.rejections()).toEqual([{ file: a, reason: 'accept' }]);
        host.rejections.set([]);

        drop(zone, [new File(['content'], a.name, { type: a.type, lastModified: a.lastModified })]);
        await fixture.whenStable();
        expect(host.rejections()).toEqual([]);
        expect(rejectionMeta()).toHaveLength(1);
      });

      it('replaces the candidates and corrects an external value violating the constraints', async () => {
        const { fixture, host, zone, names, rejectionMeta } = await setup();
        host.accept.set('.txt');
        await fixture.whenStable();
        drop(zone, [file('x.pdf', 'application/pdf')]);
        await fixture.whenStable();
        expect(rejectionMeta()).toHaveLength(1);

        const [a, b, c] = [file('a.txt'), file('b.pdf', 'application/pdf'), file('c.txt')];
        host.model.set({ files: [a, b, c, a] });
        await fixture.whenStable();
        expect(host.model().files).toEqual([a, c]);
        expect(names()).toEqual(['a.txt', 'c.txt', 'b.pdf']);
        expect(rejectionMeta()).toEqual([expect.stringContaining('File format not accepted')]);
      });
    });

    it('removes a file and moves focus to the zone after rendering', async () => {
      const { fixture, host, el, zone, browse, input, fileDrop, names, hints } = await setup();
      drop(zone, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();
      expect(isUnavailable(browse)).toBe(true);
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
      expect(isUnavailable(browse)).toBe(false);
      expect(input.disabled).toBe(false);
      expect(fileDrop.disabled()).toBe(false);
      expect(hints()).toEqual(['2 files max']);
      expect(el.querySelector('.dc-file-upload__main-hint--desktop')).not.toBeNull();
      expect(focus).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(zone);
    });

    it.each([true, false])(
      'rejects every file at limit zero, and dismissing one focuses the zone (multiple=%s)',
      async (multiple) => {
        const { fixture, host, el, zone, browse, input, fileDrop, names, hints, rejectionMeta } =
          await setup();
        host.multiple.set(multiple);
        host.model.set({ files: [file('a.txt')] });
        host.maxLength.set(0);
        await fixture.whenStable();
        expect(host.model().files).toEqual([]);
        expect(rejectionMeta()).toEqual([expect.stringContaining('Limit of 0 files reached')]);
        const focus = vi.spyOn(zone, 'focus');
        const remove = el.querySelector<HTMLButtonElement>(
          '.dc-file-upload-item__action[aria-label^="Remove"]',
        )!;
        expect(isUnavailable(browse)).toBe(true);

        remove.click();
        expect(focus).not.toHaveBeenCalled();
        await fixture.whenStable();

        expect(names()).toEqual([]);
        expect(host.uploadForm.files().touched()).toBe(false);
        expect(isUnavailable(browse)).toBe(true);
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
        'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();
      // b.txt takes the free slot: the limit is still reached.
      expect(names()).toEqual(['b.txt']);
      expect(host.model().files.map((f) => f.name)).toEqual(['b.txt']);
      expect(isUnavailable(browse)).toBe(true);
      expect(focus).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(zone);

      el.querySelector<HTMLButtonElement>(
        'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();
      expect(names()).toEqual([]);
      expect(focus).toHaveBeenCalledTimes(2);
      expect(document.activeElement).toBe(zone);
    });

    it('focuses the zone even if the limit becomes zero before the removal renders', async () => {
      const { fixture, host, el, zone, browse, rejectionMeta } = await setup();
      drop(zone, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();

      el.querySelector<HTMLButtonElement>(
        '.dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      host.maxLength.set(0);
      await fixture.whenStable();

      expect(host.model().files).toEqual([]);
      expect(rejectionMeta()).toHaveLength(1);
      expect(isUnavailable(browse)).toBe(true);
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
      const marker = el.querySelector('.dc-file-upload__label .dc-file-upload__required-marker');
      expect(marker?.getAttribute('aria-hidden')).toBe('true');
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
          [a, { state: 'uploading', progress: 40 }],
          [b, { state: 'error', message: 'Server error' }],
        ]),
      );
      await fixture.whenStable();
      expect(el.querySelectorAll('mat-progress-bar').length).toBe(1);
      expect(
        el.querySelector('.dc-file-upload-item.dc-status--danger .dc-file-upload-item__meta')
          ?.textContent,
      ).toContain('Server error');

      host.status.set(new Map([[a, { state: 'done' }]]));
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
          [a, { state: 'uploading' }],
          [b, { state: 'uploading', progress: 30 }],
        ]),
      );
      await fixture.whenStable();
      const modes = Array.from(el.querySelectorAll('mat-progress-bar')).map((bar) =>
        bar.getAttribute('mode'),
      );
      expect(modes).toEqual(['indeterminate', 'determinate']);
    });

    it('allows removal whatever the upload status: the app locks the field', async () => {
      const { fixture, host, el, zone } = await setup();
      const [a, b, c] = [file('a.txt'), file('b.txt'), file('c.txt')];
      drop(zone, [a, b, c]);
      host.maxLength.set(3);
      await fixture.whenStable();
      const removable = () =>
        Array.from(el.querySelectorAll('.dc-file-upload-item')).map(
          (item) => !!item.querySelector('.dc-file-upload-item__action[aria-label^="Remove"]'),
        );

      host.status.set(
        new Map([
          [a, { state: 'uploading' }],
          [b, { state: 'done' }],
          [c, { state: 'error', message: 'Server error' }],
        ]),
      );
      await fixture.whenStable();
      expect(host.model().files).toEqual([a, b, c]);
      expect(removable()).toEqual([true, true, true]);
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

    it.each([
      {
        multiple: true,
        drop: 'Drag and drop files here',
        active: 'Drop files to add them',
        touch: 'Import files',
      },
      {
        multiple: false,
        drop: 'Drag and drop a file here',
        active: 'Drop the file to add it',
        touch: 'Import a file',
      },
    ])(
      'words the selection hints for multiple=$multiple',
      async ({ multiple, drop, active, touch }) => {
        const { fixture, el, zone } = await setup();
        fixture.componentRef.setInput('multiple', multiple);
        await fixture.whenStable();
        const hint = (modifier: string) =>
          el.querySelector(`.dc-file-upload__main-hint--${modifier}`)?.textContent?.trim();
        expect(hint('desktop')).toBe(drop);
        expect(hint('mobile')).toBe(touch);

        const dragEnter = new Event('dragenter', { bubbles: true, cancelable: true });
        Object.defineProperty(dragEnter, 'dataTransfer', {
          value: { types: ['Files'], files: [] },
        });
        zone.dispatchEvent(dragEnter);
        await fixture.whenStable();
        expect(hint('desktop')).toBe(active);
      },
    );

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
          'a.txt rejected: file format not accepted. b.pdf rejected: file format not accepted',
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
        '1 file added. b.txt rejected: file format not accepted. c.png rejected: limit of 1 file reached',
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
        'a.txt rejected: trop volumineux (max 0 byte)',
        'polite',
      );
    });

    it('announces a removal and the candidate entering in its place', async () => {
      const { fixture, el, zone, announce } = await setup();
      fixture.componentRef.setInput('maxLength', 1);
      await fixture.whenStable();
      drop(zone, [file('a.txt'), file('b.txt')]);
      await fixture.whenStable();
      announce.mockClear();

      el.querySelector<HTMLButtonElement>(
        'dc-file-upload-item:not([rejected]) .dc-file-upload-item__action[aria-label^="Remove"]',
      )!.click();
      await fixture.whenStable();

      expect(announce).toHaveBeenCalledExactlyOnceWith('a.txt removed. 1 file added', 'polite');
    });

    it('announces a dismissed rejection as removed', async () => {
      const { fixture, el, zone, announce } = await setup();
      fixture.componentRef.setInput('accept', 'image/*');
      await fixture.whenStable();
      drop(zone, [file('a.txt')]);
      await fixture.whenStable();
      announce.mockClear();

      el.querySelector<HTMLButtonElement>(
        'dc-file-upload-item[rejected] .dc-file-upload-item__action',
      )!.click();
      await fixture.whenStable();

      expect(announce).toHaveBeenCalledExactlyOnceWith('a.txt removed', 'polite');
    });

    it('announces files moved in and out by constraint changes', async () => {
      const { fixture, zone, announce } = await setup();
      drop(zone, [file('a.txt'), file('b.pdf', 'application/pdf'), file('c.txt')]);
      await fixture.whenStable();
      announce.mockClear();

      fixture.componentRef.setInput('accept', '.txt');
      await fixture.whenStable();
      expect(announce).toHaveBeenLastCalledWith(
        'b.pdf removed: file format not accepted',
        'polite',
      );

      fixture.componentRef.setInput('maxLength', 1);
      await fixture.whenStable();
      expect(announce).toHaveBeenLastCalledWith('c.txt removed: limit of 1 file reached', 'polite');

      fixture.componentRef.setInput('accept', '');
      fixture.componentRef.setInput('maxLength', undefined);
      await fixture.whenStable();
      expect(announce).toHaveBeenLastCalledWith('2 files added', 'polite');
      expect(announce).toHaveBeenCalledTimes(3);
    });

    it('does not announce a re-selected file already rejected', async () => {
      const { fixture, zone, announce } = await setup();
      fixture.componentRef.setInput('accept', 'image/*');
      await fixture.whenStable();
      const rejected = file('a.txt');
      drop(zone, [rejected]);
      await fixture.whenStable();
      drop(zone, [rejected]);
      await fixture.whenStable();

      expect(announce.mock.calls).toEqual([['a.txt rejected: file format not accepted', 'polite']]);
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

    it('does not announce external value writes, even when corrected', async () => {
      const { fixture, upload, el, announce } = await setup();
      fixture.componentRef.setInput('maxLength', 1);
      await fixture.whenStable();
      const [a, b] = [file('a.txt'), file('b.txt')];
      upload.value.set([a, b]);
      await fixture.whenStable();
      expect(upload.value()).toEqual([a]);
      expect(el.querySelectorAll('dc-file-upload-item[rejected]')).toHaveLength(1);

      upload.value.set([]);
      await fixture.whenStable();
      expect(el.querySelectorAll('dc-file-upload-item')).toHaveLength(0);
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

    it('describes a required field as required, before the constraint hints', async () => {
      const { fixture, el, describedIds, hintId } = await setup();
      expect(el.textContent).not.toContain('Required');

      fixture.componentRef.setInput('required', true);
      await fixture.whenStable();
      const [requiredId, ...others] = describedIds();
      expect(others).toEqual([hintId]);
      const description = el.querySelector<HTMLElement>(`#${requiredId}`)!;
      expect(description.textContent?.trim()).toBe('Required');
      expect(description.classList).toContain('cdk-visually-hidden');
      // Right after the label in reading order, but outside it, so out of the accessible name.
      expect(description.previousElementSibling?.classList).toContain('dc-file-upload__label');
      const browse = el.querySelector<HTMLButtonElement>('.dc-file-upload__zone button')!;
      expect(browse.getAttribute('aria-describedby')).toBe(`${requiredId} ${hintId}`);

      fixture.componentRef.setInput('required', false);
      await fixture.whenStable();
      expect(describedIds()).toEqual([hintId]);
      expect(el.querySelector(`#${requiredId}`)).toBeNull();
    });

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

  describe('browse button description', () => {
    it('is described like the zone, including visible errors', async () => {
      const fixture = TestBed.createComponent(DcFileUpload);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const zone = el.querySelector<HTMLElement>('.dc-file-upload__zone')!;
      const browse = zone.querySelector<HTMLButtonElement>('button')!;
      const errorId = el.querySelector<HTMLElement>('.dc-file-upload__errors')!.id;
      expect(browse.getAttribute('aria-describedby')).toBe(zone.getAttribute('aria-describedby'));

      fixture.componentRef.setInput('invalid', true);
      fixture.componentRef.setInput('touched', true);
      fixture.componentRef.setInput('errors', [{ kind: 'required', message: 'Add a file' }]);
      await fixture.whenStable();
      expect(browse.getAttribute('aria-describedby')!.split(' ')).toContain(errorId);
      expect(browse.getAttribute('aria-describedby')).toBe(zone.getAttribute('aria-describedby'));
    });
  });

  describe('uploaded list', () => {
    const uploadedFile = (name: string): DcFileUploadFileInfo => ({ name, size: 7 });

    const setup = async () => {
      const fixture = TestBed.createComponent(UploadedListHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const zone = el.querySelector<HTMLElement>('.dc-file-upload__zone')!;
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
      const names = () =>
        Array.from(el.querySelectorAll('.dc-file-upload-item__name')).map((n) =>
          n.textContent?.trim(),
        );
      const dismissButtons = () =>
        Array.from(
          el.querySelectorAll<HTMLButtonElement>(
            '.dc-file-upload-item__action[aria-label^="Dismiss"]',
          ),
        );
      return {
        fixture,
        host: fixture.componentInstance,
        el,
        zone,
        announce,
        names,
        dismissButtons,
      };
    };

    it('lists uploaded files first, with a done status and a dismiss button', async () => {
      const { fixture, host, el, zone, names, dismissButtons } = await setup();
      host.uploaded.set([uploadedFile('a.txt'), uploadedFile('b.txt')]);
      drop(zone, [file('c.txt')]);
      await fixture.whenStable();

      expect(names()).toEqual(['a.txt', 'b.txt', 'c.txt']);
      const uploadedItems = el.querySelectorAll('dc-file-upload-item.dc-file-upload__uploaded');
      expect(uploadedItems).toHaveLength(2);
      uploadedItems.forEach((item) => {
        expect(item.classList).toContain('dc-status--success');
        expect(textWithoutIcons(item.querySelector('.dc-file-upload-item__meta'))).toContain(
          'Uploaded',
        );
      });
      expect(dismissButtons().map((button) => button.getAttribute('aria-label'))).toEqual([
        'Dismiss a.txt',
        'Dismiss b.txt',
      ]);
      expect(
        el.querySelectorAll('.dc-file-upload-item__action[aria-label^="Remove"]'),
      ).toHaveLength(1);
      await document.fonts.ready;
      expect((await axe.run(el)).violations).toEqual([]);
    });

    it('exposes uploaded, selected and rejected files as a list labelled by the field label', async () => {
      const { fixture, host, el, zone } = await setup();
      host.uploaded.set([uploadedFile('a.txt')]);
      drop(zone, [file('b.txt'), file('c.txt')]);
      await fixture.whenStable();

      const list = el.querySelector('.dc-file-upload__files')!;
      expect(list.getAttribute('role')).toBe('list');
      const labelId = list.getAttribute('aria-labelledby')!;
      expect(el.querySelector(`#${labelId}`)?.textContent?.trim()).toBe('Attachments');

      const items = Array.from(list.children);
      expect(items.map((item) => item.getAttribute('role'))).toEqual([
        'listitem',
        'listitem',
        'listitem',
      ]);
      expect(
        items.map((item) => item.querySelector('.dc-file-upload-item__name')?.textContent?.trim()),
      ).toEqual(['a.txt', 'b.txt', 'c.txt']);
      expect(items[2].hasAttribute('rejected')).toBe(true);
    });

    it('keeps uploaded files out of the value and of the file-count limit', async () => {
      const { fixture, host, zone } = await setup();
      host.uploaded.set([uploadedFile('a.txt'), uploadedFile('b.txt')]);
      await fixture.whenStable();
      const c = file('c.txt');
      drop(zone, [c]);
      await fixture.whenStable();

      expect(host.model().files).toEqual([c]);
      expect(host.uploadForm.files().valid()).toBe(true);
    });

    it('dismisses an uploaded file with a new array, without touching the field', async () => {
      const { fixture, host, zone, announce, names, dismissButtons } = await setup();
      const a = uploadedFile('a.txt');
      const b = uploadedFile('b.txt');
      const list = [a, b];
      host.uploaded.set(list);
      await fixture.whenStable();
      const focus = vi.spyOn(zone, 'focus');

      dismissButtons()[0].click();
      await fixture.whenStable();

      expect(host.uploaded()).toEqual([b]);
      expect(host.uploaded()).not.toBe(list);
      expect(list).toEqual([a, b]);
      expect(names()).toEqual(['b.txt']);
      expect(host.uploadForm.files().touched()).toBe(false);
      expect(announce).toHaveBeenCalledExactlyOnceWith('a.txt dismissed', 'polite');
      expect(focus).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(zone);
    });

    it('does not mark the field as touched when focus leaves after dismissing', async () => {
      const { fixture, host, zone, dismissButtons } = await setup();
      host.uploaded.set([uploadedFile('a.txt'), uploadedFile('b.txt')]);
      await fixture.whenStable();
      const focusOut = (target: HTMLElement) =>
        target.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));

      // Chrome blurs a focused element removed from the DOM: focusout without relatedTarget.
      const first = dismissButtons()[0];
      first.click();
      focusOut(first);
      await fixture.whenStable();
      expect(host.uploadForm.files().touched()).toBe(false);

      // Focus leaving from a remaining uploaded file, then from the zone.
      focusOut(dismissButtons()[0]);
      focusOut(zone);
      expect(host.uploadForm.files().touched()).toBe(false);

      // Leaving from a field control still marks the field as touched.
      focusOut(zone.querySelector('button')!);
      expect(host.uploadForm.files().touched()).toBe(true);
    });

    it('dismisses by identity, keeping another file with the same name', async () => {
      const { fixture, host, names, dismissButtons } = await setup();
      const first = uploadedFile('a.txt');
      const second = uploadedFile('a.txt');
      host.uploaded.set([first, second]);
      await fixture.whenStable();

      dismissButtons()[1].click();
      await fixture.whenStable();

      expect(host.uploaded()).toEqual([first]);
      expect(host.uploaded()[0]).toBe(first);
      expect(names()).toEqual(['a.txt']);
    });

    it('allows dismissing in readonly mode, but not when disabled', async () => {
      const { fixture, host, el, dismissButtons } = await setup();
      host.uploaded.set([uploadedFile('a.txt')]);
      host.model.set({ files: [file('b.txt')] });
      host.isReadonly.set(true);
      await fixture.whenStable();
      expect(dismissButtons()).toHaveLength(1);
      expect(el.querySelector('.dc-file-upload-item__action[aria-label^="Remove"]')).toBeNull();
      expect(el.querySelector('.dc-file-upload__selection-hint')?.textContent?.trim()).toBe(
        '1 file selected',
      );

      host.isReadonly.set(false);
      host.isDisabled.set(true);
      await fixture.whenStable();
      expect(dismissButtons()).toEqual([]);
      // A disabled field is natively disabled, out of the tab order, unlike a full one.
      const browse = el.querySelector<HTMLButtonElement>('.dc-file-upload__zone button')!;
      expect(browse.disabled).toBe(true);
      expect(browse.hasAttribute('aria-disabled')).toBe(false);
    });

    it('does not announce uploaded files written by the app', async () => {
      const { fixture, host, announce } = await setup();
      host.uploaded.set([uploadedFile('a.txt')]);
      await fixture.whenStable();
      host.uploaded.update((list) => [...list, uploadedFile('b.txt')]);
      await fixture.whenStable();

      expect(announce).not.toHaveBeenCalled();
    });

    it('keeps uploaded files not dismissed yet while a failed file is retried', async () => {
      const { fixture, host, zone, names } = await setup();
      const failed = file('d.txt');
      drop(zone, [failed]);
      await fixture.whenStable();
      // The app appends the uploaded files and keeps the failed one in the field.
      host.uploaded.update((list) => [...list, uploadedFile('a.txt')]);
      host.model.set({ files: [failed] });
      await fixture.whenStable();
      expect(names()).toEqual(['a.txt', 'd.txt']);

      // The retry succeeds: the app appends it and resets the field.
      host.uploaded.update((list) => [...list, uploadedFile('d.txt')]);
      host.uploadForm.files().reset([]);
      await fixture.whenStable();
      expect(names()).toEqual(['a.txt', 'd.txt']);
      expect(host.model().files).toEqual([]);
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

    it('treats null as an empty list, e.g. on the reset of a nullable control', async () => {
      const fixture = TestBed.createComponent(NullableReactiveFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const { control } = fixture.componentInstance;
      const zone = el.querySelector<HTMLElement>('.dc-file-upload__zone')!;
      const names = () =>
        Array.from(el.querySelectorAll('.dc-file-upload-item__name')).map((name) =>
          name.textContent?.trim(),
        );

      drop(zone, [file('a.pdf', 'application/pdf'), file('b.txt')]);
      await fixture.whenStable();
      expect(names()).toEqual(['a.pdf', 'b.txt']);

      // Restores the default value of a nullable control: `null`.
      control.reset();
      await fixture.whenStable();
      expect(control.value).toBeNull();
      expect(control.pristine).toBe(true);
      expect(names()).toEqual([]);

      drop(zone, [file('c.pdf', 'application/pdf')]);
      await fixture.whenStable();
      expect(control.value?.map(({ name }) => name)).toEqual(['c.pdf']);
    });

    it('clears the rejections on a reset without argument, after rejected files only', async () => {
      const fixture = TestBed.createComponent(AcceptReactiveFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const { control } = fixture.componentInstance;
      const rejected = () => el.querySelectorAll('dc-file-upload-item[rejected]').length;

      drop(el.querySelector<HTMLElement>('.dc-file-upload__zone')!, [file('a.txt')]);
      await fixture.whenStable();
      expect(control.value).toEqual([]);
      expect(rejected()).toBe(1);

      // Restores the default value: the same `[]` instance as the initial value.
      control.reset();
      await fixture.whenStable();
      expect(control.value).toEqual([]);
      expect(control.pristine).toBe(true);
      expect(rejected()).toBe(0);
    });

    it('corrects an external value exceeding the limit', async () => {
      const fixture = TestBed.createComponent(LimitedReactiveFormsHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const { control } = fixture.componentInstance;

      const [a, b] = [file('a.txt'), file('b.txt')];
      control.setValue([a, b]);
      await fixture.whenStable();
      expect(control.value).toEqual([a]);
      expect(el.querySelectorAll('dc-file-upload-item[rejected]')).toHaveLength(1);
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
