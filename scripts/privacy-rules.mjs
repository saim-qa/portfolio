// Content-integrity rules for built text. Pure functions so they can be unit-tested.
import { findNames } from './names.mjs';
import { APPROVED_PHONE_LAST10 } from './approved-contact.mjs';

// Candidate phone numbers: a digit run (with spaces, dots, dashes, parentheses) of 10+ digits.
const PHONE_CANDIDATE = /\+?\d[\d\s().-]{8,}\d/g;
const APPROVED_PREFIXES = ['', '0', '92', '0092'];

/** Remove the single approved public phone number (any common formatting); leave every other number. */
export function stripApprovedPhone(text) {
  return text.replace(PHONE_CANDIDATE, (m) => {
    const digits = m.replace(/\D/g, '');
    // Exactly the approved national number with one of its standard prefixes: 333..., 0333..., 92333..., 0092333...
    return APPROVED_PREFIXES.some((p) => digits === p + APPROVED_PHONE_LAST10) ? ' ' : m;
  });
}

// The one other long number the site legitimately publishes: the id in a permalink to a public GitHub Actions run of
// the FinTech Ledger repository (the case-study CI record). Only this exact URL is exempt:
//   https://github.com/saim-qa/fintech-transaction-qa/actions/runs/<11-digit id, no leading zero>
// - https only, that host, that owner and repository, that path; no /job/, /attempts/ or other suffix;
// - the id is exactly 11 digits (current run ids) and cannot start with 0, so a national-format phone number does not fit;
// - it may not be glued to a longer URL, host or number: nothing word-like or "/" may follow, and nothing
//   URL-like (word, dot, slash, colon, @ or hyphen) may precede it;
// - a query string or fragment is left in the text and scanned, so digits hidden there are still caught.
// Everything else, including run links on other repositories, still counts as a possible phone number.
const CI_PERMALINK = /(?<![\w./:@-])https:\/\/github\.com\/saim-qa\/fintech-transaction-qa\/actions\/runs\/[1-9]\d{10}(?![\w/])/g;

/** Remove approved GitHub Actions run permalinks before the phone-number scan. */
export function stripCiPermalinks(text) {
  return text.replace(CI_PERMALINK, ' ');
}

export const RULES = [
  { name: 'phone number', re: /(\+?92|\b0)3\d{2}[\s-]?\d{7}\b|\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}|\b\d{10,}\b/ },
  { name: 'local filesystem path', re: /[A-Za-z]:\\(Users|portfolio|RAG|fintech)|\/reference\//i },
  { name: 'excluded claim: 99.7 / 99.8', re: /99\.[78]/ },
  { name: 'excluded claim: 500K+ records', re: /500\s?K\+/i },
  { name: 'excluded claim: 200+ test cases', re: /200\+\s*test cases?/i },
  { name: 'excluded claim: 95%', re: /\b95\s?%/ },
  { name: 'excluded claim: 15 Postman requests', re: /\b15\s+Postman/i },
  { name: '"unseen" applied to held-out split', re: /unseen/i },
  { name: 'staging/placeholder leak', re: /lorem ipsum|TODO|FIXME/i },
];

/** Returns a list of problems for one file's text. Never includes a confidential term. */
export function scanText(text, names) {
  const problems = [];
  for (const i of findNames(text, names)) problems.push(`confidential term (list entry #${i})`);
  const scrubbed = stripCiPermalinks(stripApprovedPhone(text));
  for (const r of RULES) if (r.re.test(scrubbed)) problems.push(r.name);
  return problems;
}

/**
 * Binary documents and images may not ship, with ONE exception: the approved CV, which must sit at the
 * exact path in `cv.file` and match the pinned `cv.sha256`. Any other PDF, Word file or image fails,
 * and so does a build in which the pinned CV is absent. `entries` is [{ path, sha256 }] for every
 * non-text file, with `path` relative to the build root.
 */
export function unexpectedBinaries(entries, cv) {
  const problems = [];
  let seen = 0;
  for (const e of entries) {
    if (!/\.(pdf|docx?|png)$/i.test(e.path)) continue;
    if (e.path === cv.file) {
      seen++;
      if (e.sha256 !== cv.sha256) problems.push(`${e.path}: SHA-256 ${e.sha256.slice(0, 12)}… does not match the pinned CV ${cv.sha256.slice(0, 12)}…`);
    } else problems.push(`${e.path}: unexpected binary document/image in build`);
  }
  if (seen === 0) problems.push(`${cv.file}: the pinned CV is missing from the build`);
  return problems;
}
