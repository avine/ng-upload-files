import { dcFileFormatAccept, dcFileMatchesAccept } from './file-accept';

const file = (name: string, type = ''): File => new File(['x'], name, { type });

describe('dcFileMatchesAccept', () => {
  it('accepts everything when accept is empty', () => {
    expect(dcFileMatchesAccept(file('a.exe'), '')).toBe(true);
    expect(dcFileMatchesAccept(file('a.exe'), undefined)).toBe(true);
  });

  it('matches extensions case-insensitively', () => {
    expect(dcFileMatchesAccept(file('Report.PDF'), '.pdf')).toBe(true);
    expect(dcFileMatchesAccept(file('report.docx'), '.pdf')).toBe(false);
  });

  it('matches wildcard and exact MIME types', () => {
    expect(dcFileMatchesAccept(file('a.png', 'image/png'), 'image/*')).toBe(true);
    expect(dcFileMatchesAccept(file('a.pdf', 'application/pdf'), 'image/*')).toBe(false);
    expect(dcFileMatchesAccept(file('a.pdf', 'application/pdf'), 'application/pdf')).toBe(true);
  });

  it('matches any token of a list', () => {
    expect(dcFileMatchesAccept(file('a.pdf', 'application/pdf'), 'image/*, .pdf')).toBe(true);
  });
});

describe('dcFileFormatAccept', () => {
  it('shows extensions uppercase without the dot', () => {
    expect(dcFileFormatAccept('.pdf,.docx')).toBe('PDF, DOCX');
  });

  it('uppercases MIME types and normalizes separators', () => {
    expect(dcFileFormatAccept('image/* ,  .pdf')).toBe('IMAGE/*, PDF');
  });

  it('ignores empty tokens', () => {
    expect(dcFileFormatAccept('image/*,')).toBe('IMAGE/*');
    expect(dcFileFormatAccept('')).toBe('');
  });

  it('removes duplicates', () => {
    expect(dcFileFormatAccept('.jpg,.JPG,.jpeg')).toBe('JPG, JPEG');
  });
});
