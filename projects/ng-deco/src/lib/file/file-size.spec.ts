import { dcFileFormatSize } from './file-size';

/** Intl uses (narrow) no-break spaces depending on the locale. */
const normalize = (value: string): string => value.replace(/\s/g, ' ');

describe('dcFileFormatSize', () => {
  it('uses decimal multiples', () => {
    expect(normalize(dcFileFormatSize(1500, 'en'))).toBe('1.5 kB');
    expect(normalize(dcFileFormatSize(1_500_000, 'en'))).toBe('1.5 MB');
  });

  it('stops at gigabytes', () => {
    expect(normalize(dcFileFormatSize(2_000_000_000_000, 'en'))).toBe('2,000 GB');
  });

  it('formats according to the locale', () => {
    expect(normalize(dcFileFormatSize(1_500_000, 'fr'))).toBe('1,5 Mo');
  });

  it('clamps negative sizes to zero', () => {
    expect(dcFileFormatSize(-5, 'en')).toBe(dcFileFormatSize(0, 'en'));
  });
});
