import { _isSameFile, _numberOrUndefined, _sameFileList, _uniqueFiles } from './_file-upload-utils';

const file = (name: string, size = 10, lastModified = 1): File => {
  const result = new File(['x'], name, { lastModified });
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('_isSameFile', () => {
  it('compares names, sizes and last-modified timestamps', () => {
    expect(_isSameFile(file('a.txt'), file('a.txt'))).toBe(true);
    expect(_isSameFile(file('a.txt'), file('b.txt'))).toBe(false);
    expect(_isSameFile(file('a.txt', 10), file('a.txt', 20))).toBe(false);
    expect(_isSameFile(file('a.txt', 10, 1), file('a.txt', 10, 2))).toBe(false);
  });
});

describe('_uniqueFiles', () => {
  it('removes duplicates, keeping the first instance and the order', () => {
    const [a, b, aCopy, c] = [file('a'), file('b'), file('a'), file('c')];
    const result = _uniqueFiles([a, b, aCopy, c]);
    expect(result).toEqual([a, b, c]);
    expect(result[0]).toBe(a);
  });

  it('returns a new array', () => {
    const files = [file('a')];
    expect(_uniqueFiles(files)).not.toBe(files);
  });
});

describe('_sameFileList', () => {
  it('compares instances by index', () => {
    const [a, b] = [file('a'), file('b')];
    expect(_sameFileList([a, b], [a, b])).toBe(true);
    expect(_sameFileList([a, b], [b, a])).toBe(false);
    expect(_sameFileList([a], [a, b])).toBe(false);
    expect(_sameFileList([a], [file('a')])).toBe(false);
    expect(_sameFileList([], [])).toBe(true);
  });
});

describe('_numberOrUndefined', () => {
  it('converts numbers and numeric strings', () => {
    expect(_numberOrUndefined(3)).toBe(3);
    expect(_numberOrUndefined('5000')).toBe(5000);
  });

  it('returns undefined for empty values', () => {
    expect(_numberOrUndefined(undefined)).toBeUndefined();
    expect(_numberOrUndefined(null)).toBeUndefined();
    expect(_numberOrUndefined('')).toBeUndefined();
  });

  it('returns undefined for non finite values', () => {
    expect(_numberOrUndefined('5MB')).toBeUndefined();
    expect(_numberOrUndefined(Number.NaN)).toBeUndefined();
    expect(_numberOrUndefined(Infinity)).toBeUndefined();
  });
});
