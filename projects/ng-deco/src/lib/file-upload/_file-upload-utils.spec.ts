import { _numberOrUndefined } from './_file-upload-utils';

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
