// Parses the confidential-names list. Format: ONE line, comma-separated.
//   Alpha, Beta Gamma ,, R/S
// Entries are trimmed, empty entries are ignored, and matching elsewhere is literal
// (case-insensitive substring), so characters such as / . + ( ) * are not special.
// Runs of whitespace (spaces, tabs, line breaks, no-break spaces) are collapsed to one space
// in both the terms and the scanned text before matching, so "Two  Words" and "Two\tWords" match.
// Terms therefore cannot contain a comma. A line break inside the value is rejected,
// because the format is single-line by design (multi-line secrets can be redacted unreliably).
// Error messages never include any term.
const collapse = (s) => s.replace(/\s+/g, ' ');

export function parseNames(raw) {
  if (typeof raw !== 'string') return { names: [], error: 'confidential-names list is missing' };
  const value = raw.replace(/^\uFEFF/, '').replace(/[\r\n]+$/, '');
  if (/[\r\n]/.test(value)) {
    return { names: [], error: 'confidential-names list must be a single comma-separated line (found a line break)' };
  }
  const names = value.split(',').map((s) => collapse(s).trim()).filter(Boolean);
  if (names.length === 0) return { names: [], error: 'confidential-names list has no usable entries' };
  return { names, error: null };
}

export function findNames(text, names) {
  const hay = collapse(text).toLowerCase();
  const hits = [];
  names.forEach((n, i) => { if (hay.includes(n.toLowerCase())) hits.push(i + 1); });
  return hits; // 1-based entry numbers only; never the terms themselves
}
