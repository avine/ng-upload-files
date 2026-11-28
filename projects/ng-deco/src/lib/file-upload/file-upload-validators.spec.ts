import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { form } from '@angular/forms/signals';
import { dcFileUploadValidator, dcValidateFileUpload } from './file-upload-validators';

const file = (name: string, type = '', size = 10, lastModified = 1): File => {
  const result = new File(['x'], name, { type, lastModified });
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('dcFileUploadValidator', () => {
  it('works as a ReactiveForms validator', () => {
    const control = new FormControl<File[]>([file('a'), file('b')], {
      validators: dcFileUploadValidator({ maxFiles: 1 }),
    });
    expect(control.errors).toEqual({ dcFileUpload: { maxFiles: { max: 1, actual: 2 } } });
  });
});

describe('dcValidateFileUpload', () => {
  it('makes the field invalid while a file does not match the current constraints', () => {
    const accept = signal('.txt');
    const maxFileSize = signal<number | undefined>(undefined);
    const model = signal({ files: [new File(['content'], 'a.txt')] });
    const uploadForm = TestBed.runInInjectionContext(() =>
      form(model, (path) => {
        dcValidateFileUpload(path.files, {
          accept: () => accept(),
          maxFileSize: () => maxFileSize(),
          message: 'Some files no longer match',
        });
      }),
    );
    expect(uploadForm.files().invalid()).toBe(false);

    accept.set('.pdf');
    expect(uploadForm.files().errors()).toEqual([
      expect.objectContaining({ kind: 'dcFileUpload', message: 'Some files no longer match' }),
    ]);

    accept.set('');
    maxFileSize.set(3);
    expect(uploadForm.files().invalid()).toBe(true);

    maxFileSize.set(undefined);
    expect(uploadForm.files().invalid()).toBe(false);
  });

  it('accepts fixed values', () => {
    const model = signal({ files: [new File(['content'], 'a.txt')] });
    const uploadForm = TestBed.runInInjectionContext(() =>
      form(model, (path) => dcValidateFileUpload(path.files, { accept: '.pdf' })),
    );
    expect(uploadForm.files().errors()).toEqual([
      expect.objectContaining({ kind: 'dcFileUpload' }),
    ]);
  });
});
