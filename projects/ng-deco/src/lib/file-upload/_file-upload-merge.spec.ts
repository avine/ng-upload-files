import { _mergeFiles } from './_file-upload-merge';

const file = (name: string, type = '', size = 10, lastModified = 1): File => {
  const result = new File(['x'], name, { type, lastModified });
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('_mergeFiles', () => {
  it('appends accepted files in multiple mode', () => {
    const a = file('a.txt');
    const b = file('b.txt');
    expect(_mergeFiles([a], [b], {}).files).toEqual([a, b]);
  });

  it('rejects files by accept and size', () => {
    const big = file('big.png', 'image/png', 2000);
    const doc = file('a.doc', 'application/msword');
    const { files, rejections } = _mergeFiles([], [big, doc], {
      accept: 'image/*',
      maxFileSize: 1000,
    });
    expect(files).toEqual([]);
    expect(rejections).toEqual([
      { file: big, reason: 'maxFileSize' },
      { file: doc, reason: 'accept' },
    ]);
  });

  it('rejects files beyond maxFiles, keeping the first ones', () => {
    const [a, b, c] = [file('a'), file('b'), file('c')];
    const { files, rejections } = _mergeFiles([a], [b, c], { maxFiles: 2 });
    expect(files).toEqual([a, b]);
    expect(rejections).toEqual([{ file: c, reason: 'maxFiles' }]);
  });

  it('ignores duplicates', () => {
    const a = file('a.txt');
    const copy = file('a.txt');
    expect(_mergeFiles([a], [copy], {}).files).toEqual([a]);
  });

  it('replaces the value in single mode', () => {
    const [a, b, c] = [file('a'), file('b'), file('c')];
    const { files, rejections } = _mergeFiles([a], [b, c], { multiple: false });
    expect(files).toEqual([b]);
    expect(rejections).toEqual([{ file: c, reason: 'maxFiles' }]);
  });

  it('keeps the current instance when the same file is selected again in single mode', () => {
    const a = file('a.txt');
    const copy = new File(['x'], a.name, { type: a.type, lastModified: a.lastModified });
    Object.defineProperty(copy, 'size', { value: a.size });
    const { files, rejections } = _mergeFiles([a], [copy], { multiple: false });
    expect(files).toHaveLength(1);
    expect(files[0]).toBe(a);
    expect(rejections).toEqual([]);
  });

  it('keeps the current value in single mode when nothing is accepted', () => {
    const a = file('a.png', 'image/png');
    expect(
      _mergeFiles([a], [file('b.txt', 'text/plain')], { multiple: false, accept: 'image/*' }).files,
    ).toEqual([a]);
  });
});
