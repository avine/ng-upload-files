import { _diffPartitions, _isEmptyDiff } from './_file-upload-diff';
import type { _FilePartition } from './_file-upload-partition';

const file = (name: string) => new File(['x'], name);
const empty: _FilePartition = { value: [], rejections: [] };
const noChange = { removed: [], excluded: [], added: [], rejected: [] };

describe('_diffPartitions', () => {
  const [a, b, c] = [file('a'), file('b'), file('c')];

  it('reports added files and new rejections', () => {
    const next: _FilePartition = {
      value: [a, b],
      rejections: [{ file: c, reason: 'maxFiles' }],
    };
    expect(_diffPartitions(empty, next)).toEqual({
      ...noChange,
      added: [a, b],
      rejected: [{ file: c, reason: 'maxFiles' }],
    });
  });

  it('reports a removed file and the candidate entering in its place', () => {
    const previous: _FilePartition = {
      value: [a, b],
      rejections: [{ file: c, reason: 'maxFiles' }],
    };
    const next: _FilePartition = { value: [b, c], rejections: [] };
    expect(_diffPartitions(previous, next)).toEqual({ ...noChange, removed: [a], added: [c] });
  });

  it('reports files moved out of the value by a constraint change', () => {
    const previous: _FilePartition = { value: [a, b], rejections: [] };
    const next: _FilePartition = { value: [a], rejections: [{ file: b, reason: 'accept' }] };
    expect(_diffPartitions(previous, next)).toEqual({
      ...noChange,
      excluded: [{ file: b, reason: 'accept' }],
    });
  });

  it('reports a rejection whose reason changed', () => {
    const previous: _FilePartition = { value: [a], rejections: [{ file: b, reason: 'maxFiles' }] };
    const next: _FilePartition = { value: [a], rejections: [{ file: b, reason: 'accept' }] };
    expect(_diffPartitions(previous, next)).toEqual({
      ...noChange,
      rejected: [{ file: b, reason: 'accept' }],
    });
  });

  it('reports a dismissed rejection as removed', () => {
    const previous: _FilePartition = { value: [a], rejections: [{ file: b, reason: 'accept' }] };
    const next: _FilePartition = { value: [a], rejections: [] };
    expect(_diffPartitions(previous, next)).toEqual({ ...noChange, removed: [b] });
  });

  it('reports nothing when the lists are unchanged', () => {
    const partition: _FilePartition = {
      value: [a],
      rejections: [{ file: b, reason: 'accept' }],
    };
    const copy: _FilePartition = {
      value: [a],
      rejections: [{ file: b, reason: 'accept' }],
    };
    const diff = _diffPartitions(partition, copy);
    expect(diff).toEqual(noChange);
    expect(_isEmptyDiff(diff)).toBe(true);
  });

  it('is not empty as soon as one list changed', () => {
    expect(_isEmptyDiff(_diffPartitions(empty, { value: [a], rejections: [] }))).toBe(false);
  });
});
