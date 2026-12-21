/**
 * Small text helpers for keyword extraction. Used to build the Jira text search, to
 * shortlist candidates, and by the keyword fallback matcher.
 */

const STOPWORDS = new Set(
  (
    'a about after again all also an and any are as at be because been before being but by can cannot could ' +
    'customer customers did do does doing done each for from get getting got had has have having he her here ' +
    'hi hello how i if in into is issue issues it its just me more most my no not now of on once only or other ' +
    'our out over please problem problems same she should since so some still such thank thanks than that the ' +
    'their them then there these they this those through to too under until up us very was we were what when ' +
    'where which while who why will with would you your'
  ).split(' '),
);

export interface Term {
  /** Normalised form used for comparison. */
  stem: string;
  /** First spelling seen in the text, for display and search. */
  raw: string;
  /** Error codes, versions, acronyms: much stronger evidence than ordinary words. */
  isIdentifier: boolean;
}

/** Deliberately light: only merges plain inflections such as export / exports / exporting. */
const stem = (word: string): string => {
  if (word.length > 5) return word.replace(/(ing|ed|es|s)$/, '');
  if (word.length > 3) return word.replace(/s$/, '');
  return word;
};

const looksLikeIdentifier = (token: string): boolean =>
  token.length >= 3 && (/[\d_]/.test(token) || (/[A-Z]/.test(token) && token === token.toUpperCase()));

/** Distinct meaningful terms of a text, keyed by stem, in order of first appearance. */
export function extractTerms(text: string): Map<string, Term> {
  const terms = new Map<string, Term>();
  for (const token of text.match(/[\p{L}\p{N}_]+/gu) ?? []) {
    const lower = token.toLowerCase();
    if (lower.length < 3 || STOPWORDS.has(lower)) continue;
    const isIdentifier = looksLikeIdentifier(token);
    const key = isIdentifier ? lower : stem(lower);
    if (!terms.has(key)) terms.set(key, { stem: key, raw: token, isIdentifier });
  }
  return terms;
}

/** Cuts text at a word boundary and marks the cut, so prompts stay within a token budget. */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > maxLength * 0.8 ? lastSpace : maxLength)} […]`;
}
