/**
 * Matching service — the "find, match, explain" flow behind "Analyze Ticket".
 *
 *   1. Find:    candidateService collects engineering issues from Jira.
 *   2. Match:   llmMatcher asks Claude which ones describe the same problem.
 *   3. Explain: every suggestion carries a reason, the evidence and what doesn't line up,
 *               and the result carries an overall verdict so the panel can say
 *               "not enough evidence" instead of always showing a winner.
 *
 * If the AI is unavailable, keywordMatcher provides a clearly labelled fallback.
 */
import type { AnalysisResult, AnalysisVerdict, MatchSuggestion, SupportTicket } from '../../shared/types';
import { findCandidates, type CandidateScope } from './candidateService';
import type { CandidateIssue } from './jiraService';
import { keywordSuggestions, scoreByKeywords } from './keywordMatcher';
import { matchWithLlm } from './llmMatcher';

export type MatchResult = Omit<AnalysisResult, 'ticket' | 'analyzedAt'>;

/** How many candidates are sent to the AI. Keeps the prompt small enough to answer in time. */
const MAX_LLM_CANDIDATES = 40;
/** Of those, how many are the most recently updated rather than the best keyword hits. */
const RECENT_SLOTS = 10;

/** Same boundaries as the confidence bands in the UI (frontend/utils/format.ts). */
const MATCH_THRESHOLD = 0.8;
const UNCERTAIN_THRESHOLD = 0.5;

const SCOPE_DESCRIPTION: Record<CandidateScope, string> = {
  custom: 'the configured ENGINEERING_JQL scope',
  'other-projects': 'the other projects you can see',
  'same-project': 'this project',
};

/**
 * Keyword hits first, then the most recently updated. The recent slots keep issues in
 * play that share no words with the ticket, which keyword ranking alone would drop.
 */
function shortlist(ticket: SupportTicket, candidates: CandidateIssue[]): CandidateIssue[] {
  if (candidates.length <= MAX_LLM_CANDIDATES) return candidates;

  const byKeyword = scoreByKeywords(ticket, candidates).map((score) => score.candidate);
  const picked = new Map(byKeyword.slice(0, MAX_LLM_CANDIDATES - RECENT_SLOTS).map((c) => [c.key, c]));
  const byRecency = [...candidates].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const candidate of [...byRecency, ...byKeyword]) {
    if (picked.size >= MAX_LLM_CANDIDATES) break;
    picked.set(candidate.key, candidate);
  }
  return [...picked.values()];
}

function verdictFor(suggestions: MatchSuggestion[]): AnalysisVerdict {
  const best = suggestions[0];
  if (!best || best.confidence < UNCERTAIN_THRESHOLD) return 'no_match';
  return best.relationship === 'same_problem' && best.confidence >= MATCH_THRESHOLD ? 'match' : 'uncertain';
}

function defaultAssessment(verdict: AnalysisVerdict, suggestions: MatchSuggestion[]): string {
  const best = suggestions[0];
  if (verdict === 'match' && best) return `${best.issue.key} looks like the same problem.`;
  if (verdict === 'uncertain') return 'There are plausible candidates, but none is a clear match.';
  return 'None of the engineering issues clearly describes this problem.';
}

export async function findMatches(ticket: SupportTicket): Promise<MatchResult> {
  const { candidates, scope } = await findCandidates(ticket);
  console.log(`[matchingService] ${ticket.key}: ${candidates.length} candidate(s) from ${scope}`);

  if (candidates.length === 0) {
    return {
      suggestions: [],
      verdict: 'no_match',
      assessment: `No engineering issues were found in ${SCOPE_DESCRIPTION[scope]} to compare this ticket with.`,
      missingInformation: null,
      candidatesConsidered: 0,
      source: 'ai',
      notice: null,
    };
  }

  const shortlisted = shortlist(ticket, candidates);
  const shortlistNotice =
    shortlisted.length < candidates.length
      ? `${candidates.length} issues were found; the ${shortlisted.length} most relevant were analysed.`
      : null;

  try {
    const { suggestions, assessment, missingInformation } = await matchWithLlm(ticket, shortlisted);
    const verdict = verdictFor(suggestions);
    return {
      suggestions,
      verdict,
      assessment: assessment || defaultAssessment(verdict, suggestions),
      // Only relevant while the outcome is still open.
      missingInformation: verdict === 'match' ? null : missingInformation,
      candidatesConsidered: shortlisted.length,
      source: 'ai',
      notice: shortlistNotice,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[matchingService] AI matching failed, using keyword fallback: ${reason}`, error);

    const suggestions = keywordSuggestions(scoreByKeywords(ticket, candidates));
    return {
      suggestions,
      // Word overlap can't confirm a match, so the fallback never claims one.
      verdict: suggestions.length ? 'uncertain' : 'no_match',
      assessment: suggestions.length
        ? 'These issues share wording with the ticket. Check them before linking.'
        : 'No engineering issue shares enough wording with this ticket.',
      missingInformation: null,
      candidatesConsidered: candidates.length,
      source: 'keyword',
      notice: `AI matching was unavailable (${reason}). Showing keyword overlap only, which is less reliable.`,
    };
  }
}
