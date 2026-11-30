import { _partitionFiles, _replaceCandidates } from './_file-upload-partition';

const file = (name: string, type = '', size = 10): File => {
  const result = new File(['x'], name, { type });
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('_partitionFiles', () => {
  it('puts every candidate in the value without constraints, in order', () => {
    const [a, b, c] = [file('a'), file('b'), file('c')];
    expect(_partitionFiles([a, b, c], {})).toEqual({ value: [a, b, c], rejections: [] });
  });

  it('rejects files with their first violation: accept, then maxFileSize', () => {
    const big = file('big.png', 'image/png', 2000);
    const bigDoc = file('a.doc', 'application/msword', 2000);
    const { value, rejections } = _partitionFiles([big, bigDoc], {
      accept: 'image/*',
      maxFileSize: 1000,
    });
    expect(value).toEqual([]);
    expect(rejections).toEqual([
      { file: big, reason: 'maxFileSize' },
      { file: bigDoc, reason: 'accept' },
    ]);
  });

  it('rejects valid files once the slots are taken, keeping the first ones', () => {
    const [a, b, c] = [file('a'), file('b'), file('c')];
    expect(_partitionFiles([a, b, c], { maxFiles: 2 })).toEqual({
      value: [a, b],
      rejections: [{ file: c, reason: 'maxFiles' }],
    });
  });

  it('does not give a slot to an invalid file', () => {
    const [a, b] = [file('a.txt', 'text/plain'), file('b.png', 'image/png')];
    expect(_partitionFiles([a, b], { accept: 'image/*', maxFiles: 1 })).toEqual({
      value: [b],
      rejections: [{ file: a, reason: 'accept' }],
    });
  });

  it('rejects every valid file with maxFiles 0', () => {
    const [a, b] = [file('a'), file('b')];
    expect(_partitionFiles([a, b], { maxFiles: 0 })).toEqual({
      value: [],
      rejections: [
        { file: a, reason: 'maxFiles' },
        { file: b, reason: 'maxFiles' },
      ],
    });
  });

  it('keeps the rejections in candidate order across reasons', () => {
    const [a, b, c, d] = [
      file('a.png', 'image/png'),
      file('b.txt', 'text/plain'),
      file('c.png', 'image/png'),
      file('d.png', 'image/png', 5000),
    ];
    expect(
      _partitionFiles([a, b, c, d], { accept: 'image/*', maxFileSize: 1000, maxFiles: 1 }),
    ).toEqual({
      value: [a],
      rejections: [
        { file: b, reason: 'accept' },
        { file: c, reason: 'maxFiles' },
        { file: d, reason: 'maxFileSize' },
      ],
    });
  });

  it('handles no candidates', () => {
    expect(_partitionFiles([], { maxFiles: 0 })).toEqual({ value: [], rejections: [] });
  });
});

describe('_replaceCandidates', () => {
  it('replaces the current file when an incoming file is valid', () => {
    const [a, b, c] = [file('a'), file('b'), file('c')];
    expect(_replaceCandidates([a], [b, c], {})).toEqual([b, c]);
  });

  it('keeps the current file before the incoming files when none is valid', () => {
    const a = file('a.png', 'image/png');
    const b = file('b.txt', 'text/plain');
    const result = _replaceCandidates([a], [b], { accept: 'image/*' });
    // `toEqual` considers any two `File` instances equal: compare instances one by one.
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(a);
    expect(result[1]).toBe(b);
  });

  it('keeps the current instance when the same file is selected again', () => {
    const a = file('a.txt');
    const copy = file('a.txt');
    const result = _replaceCandidates([a], [copy], {});
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(a);
  });

  it('removes duplicates among the incoming files', () => {
    const [a, copy] = [file('a'), file('a')];
    expect(_replaceCandidates([], [a, copy], {})).toEqual([a]);
  });
});
