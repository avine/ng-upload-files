import type { DcFileUploadViolations } from './file-upload-types';
import { dcFileUploadViolations } from './file-upload-violations';

const file = (name: string, type = '', size = 10, lastModified = 1): File => {
  const result = new File(['x'], name, { type, lastModified });
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('dcFileUploadViolations', () => {
  it('returns null for valid files', () => {
    expect(
      dcFileUploadViolations([file('a.png', 'image/png')], { accept: 'image/*', maxFiles: 1 }),
    ).toBeNull();
    expect(dcFileUploadViolations(null, { maxFiles: 1 })).toBeNull();
  });

  it('reports every violation', () => {
    const doc = file('a.doc', 'application/msword', 5000);
    expect(
      dcFileUploadViolations([doc, doc], { accept: 'image/*', maxFileSize: 100, maxFiles: 1 }),
    ).toEqual({
      accept: [doc, doc],
      maxFileSize: [doc, doc],
      maxFiles: { max: 1, actual: 2 },
    });
  });

  it('returns the exported violations type', () => {
    expectTypeOf(dcFileUploadViolations).returns.toEqualTypeOf<DcFileUploadViolations | null>();
  });

  it('treats maxFileSize as inclusive', () => {
    const exact = file('a.txt', 'text/plain', 100);
    expect(dcFileUploadViolations([exact], { maxFileSize: 100 })).toBeNull();
    expect(dcFileUploadViolations([exact], { maxFileSize: 99 })).toEqual({ maxFileSize: [exact] });
  });
});
