/**
 * Builds up to two uppercase initials from a name.
 *
 * Trims surrounding whitespace, replaces the first whitespace run with a space, and
 * joins the first characters of the first two space-separated segments.
 *
 * @param name Name from which to extract initials.
 * @returns Uppercase initials, or an empty string for a blank name.
 *
 * @example
 * ```ts
 * _buildInitials('John Doe'); // 'JD'
 * _buildInitials('John Junior Doe'); // 'JJ'
 * ```
 */
export const _buildInitials = (name: string): string =>
  name
    .trim()
    .replace(/\s+/, ' ')
    .split(' ')
    .slice(0, 2)
    .reduce((initials, word) => initials + word.charAt(0), '')
    .toUpperCase();
