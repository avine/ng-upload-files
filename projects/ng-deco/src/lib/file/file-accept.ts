/**
 * Checks whether a file matches any token in a comma-separated native `accept` string.
 *
 * Supports filename extensions (`.pdf`), wildcard MIME types (`image/*`), and exact MIME types
 * (`application/pdf`), with case-insensitive comparisons. Surrounding whitespace and empty
 * tokens are ignored; an undefined string or a list with no nonempty tokens accepts every file.
 *
 * Extension tokens match the end of the filename, while MIME tokens use `file.type` without
 * inferring it from the filename or inspecting the file contents.
 *
 * @param file File whose name and MIME type are checked.
 * @param accept Comma-separated allowed extensions or MIME types, or undefined for no restriction.
 * @returns Whether at least one token matches, or no nonempty tokens are specified.
 *
 * @example
 * ```ts
 * import { dcFileMatchesAccept } from '../file';
 *
 * const file = new File([''], 'report.PDF', { type: 'application/pdf' });
 * dcFileMatchesAccept(file, 'image/*, .pdf'); // true
 * dcFileMatchesAccept(file, 'image/*'); // false
 * dcFileMatchesAccept(file, undefined); // true
 * ```
 *
 * @see {@link dcFileFormatAccept}
 */
export const dcFileMatchesAccept = (file: File, accept: string | undefined): boolean => {
  const tokens = (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith('.')) {
      return name.endsWith(token);
    }
    if (token.endsWith('/*')) {
      return type.startsWith(token.slice(0, -1));
    }
    return type === token;
  });
};

/**
 * Formats an `accept` string as a comma-separated list of uppercase labels.
 *
 * Removes the leading dot from extension tokens and uppercases every label, including
 * MIME types. Surrounding whitespace and empty tokens are ignored. Duplicate labels are
 * removed after normalization, preserving the order of their first occurrence.
 *
 * @param accept Comma-separated extensions or MIME types to display.
 * @returns Normalized labels joined by `, `, or an empty string when no labels remain.
 *
 * @example
 * ```ts
 * import { dcFileFormatAccept } from '../file';
 *
 * dcFileFormatAccept('.pdf, .PDF, image/*'); // 'PDF, IMAGE/*'
 * ```
 *
 * @see {@link dcFileMatchesAccept}
 */
export const dcFileFormatAccept = (accept: string): string => {
  const labels = accept
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean)
    .map((token) => (token.startsWith('.') ? token.slice(1) : token))
    .map((token) => token.toUpperCase());
  return [...new Set(labels)].join(', ');
};
