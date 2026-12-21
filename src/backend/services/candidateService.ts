/**
 * Finding — collects the engineering issues a support ticket is compared against.
 *
 * Two searches run in parallel and are merged:
 *   - recent:  the most recently updated issues in scope. Catches matches that share no
 *              words with the ticket (customers and engineers describe things differently).
 *   - keyword: issues whose text contains the ticket's distinctive words. Catches older
 *              issues that have dropped out of the recent page.
 *
 * Scope: set the Forge variable ENGINEERING_JQL to a JQL filter (no ORDER BY), e.g.
 *   forge variables set -e development ENGINEERING_JQL 'project in (ENG, PAY)'
 * Without it, every project except the support ticket's own project is searched.
 */
import type { SupportTicket } from '../../shared/types';
import { extractTerms } from '../utils/text';
import { searchEngineeringIssues, type CandidateIssue } from './jiraService';

const RECENT_LIMIT = 100;
const KEYWORD_LIMIT = 50;
const MAX_SEARCH_TERMS = 6;

export type CandidateScope = 'custom' | 'other-projects' | 'same-project';

export interface CandidateSearch {
  candidates: CandidateIssue[];
  scope: CandidateScope;
}

/** The ticket's most distinctive words: identifiers first, then summary words, then longer words. */
function searchTerms(ticket: SupportTicket): string[] {
  const inSummary = extractTerms(ticket.summary);
  return [...extractTerms(`${ticket.summary}\n${ticket.description}`).values()]
    .map((term) => ({
      raw: term.raw,
      rank: (term.isIdentifier ? 4 : 0) + (inSummary.has(term.stem) ? 2 : 0) + Math.min(term.raw.length, 12) / 12,
    }))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, MAX_SEARCH_TERMS)
    .map((term) => term.raw);
}

async function searchScope(scopeJql: string, ticket: SupportTicket): Promise<CandidateIssue[]> {
  const base = `(${scopeJql}) AND issuekey != ${ticket.key}`;
  // Terms contain only letters, digits and underscores (see extractTerms), so they are safe inside quotes.
  const terms = searchTerms(ticket);
  const textClause = terms.map((term) => `text ~ "${term}"`).join(' OR ');

  const [recent, byKeyword] = await Promise.all([
    searchEngineeringIssues(`${base} ORDER BY updated DESC`, RECENT_LIMIT),
    terms.length
      ? searchEngineeringIssues(`${base} AND (${textClause}) ORDER BY updated DESC`, KEYWORD_LIMIT).catch(
          (error: unknown) => {
            // The recent page alone is still a usable candidate set.
            console.warn('[candidateService] keyword search failed, continuing without it', error);
            return [] as CandidateIssue[];
          },
        )
      : Promise.resolve([] as CandidateIssue[]),
  ]);

  const merged = new Map<string, CandidateIssue>();
  for (const issue of [...byKeyword, ...recent]) merged.set(issue.key, issue);
  return [...merged.values()];
}

export async function findCandidates(ticket: SupportTicket): Promise<CandidateSearch> {
  const customJql = process.env.ENGINEERING_JQL?.trim();
  if (customJql) {
    return { candidates: await searchScope(customJql, ticket), scope: 'custom' };
  }

  const projectKey = ticket.key.slice(0, ticket.key.lastIndexOf('-'));
  const elsewhere = await searchScope(`project != "${projectKey}"`, ticket);
  if (elsewhere.length > 0) return { candidates: elsewhere, scope: 'other-projects' };

  // Small or demo sites often keep support tickets and engineering work in one project.
  return { candidates: await searchScope(`project = "${projectKey}"`, ticket), scope: 'same-project' };
}
