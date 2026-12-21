/**
 * Keyword matcher — scores candidates by the words they share with the support ticket.
 *
 * It has two jobs:
 *   1. Shortlisting: when there are more candidates than we send to the AI, pick the
 *      ones with the most overlap.
 *   2. Fallback: produce suggestions when the AI is unavailable.
 *
 * Word overlap cannot tell "same problem" from "same feature, different problem", and it
 * misses matches that share no vocabulary ("garbled characters" vs "UTF-8 encoding"). So
 * fallback suggestions are capped below the "High" confidence band and never produce a
 * 'match' verdict.
 */
import type { MatchSuggestion, SupportTicket } from '../../shared/types';
import { extractTerms } from '../utils/text';
import type { CandidateIssue } from './jiraService';

export interface KeywordScore {
  candidate: CandidateIssue;
  /** 0–1: share of the ticket's most distinctive terms that the candidate contains. */
  score: number;
  /** Shared terms, most distinctive first. */
  sharedTerms: string[];
}

/** The ticket's most distinctive terms decide the score; the rest of a long description doesn't dilute it. */
const TOP_TICKET_TERMS = 8;
const SUMMARY_BOOST = 1.5;
const IDENTIFIER_BOOST = 2;

/** Above this, word overlap alone would look more certain than it is. */
const MAX_KEYWORD_CONFIDENCE = 0.6;
const MIN_KEYWORD_SCORE = 0.15;
const MAX_KEYWORD_SUGGESTIONS = 5;

const candidateText = (c: CandidateIssue): string =>
  [c.summary, c.description, c.labels.join(' '), c.components.join(' ')].join('\n');

/** Scores every candidate against the ticket. Sorted best first. */
export function scoreByKeywords(ticket: SupportTicket, candidates: CandidateIssue[]): KeywordScore[] {
  const ticketTerms = [...extractTerms(`${ticket.summary}\n${ticket.description}`).values()];
  const docs = candidates.map((candidate) => ({
    candidate,
    summary: extractTerms(candidate.summary),
    all: extractTerms(candidateText(candidate)),
  }));

  // Terms that appear in few candidates are more telling than ones that appear in all.
  const documentFrequency = new Map<string, number>();
  for (const doc of docs) {
    for (const key of doc.all.keys()) documentFrequency.set(key, (documentFrequency.get(key) ?? 0) + 1);
  }
  const weight = (stem: string, isIdentifier: boolean): number =>
    Math.log(1 + docs.length / (documentFrequency.get(stem) ?? 0.5)) * (isIdentifier ? IDENTIFIER_BOOST : 1);

  const weighted = ticketTerms
    .map((term) => ({ term, weight: weight(term.stem, term.isIdentifier) }))
    .sort((a, b) => b.weight - a.weight);
  const best = weighted.slice(0, TOP_TICKET_TERMS).reduce((sum, t) => sum + t.weight * SUMMARY_BOOST, 0);

  return docs
    .map(({ candidate, summary, all }) => {
      const shared = weighted.filter(({ term }) => all.has(term.stem));
      const total = shared.reduce(
        (sum, { term, weight: w }) => sum + w * (summary.has(term.stem) ? SUMMARY_BOOST : 1),
        0,
      );
      return {
        candidate,
        score: best > 0 ? Math.min(1, total / best) : 0,
        sharedTerms: shared.map(({ term }) => term.raw),
      };
    })
    .sort((a, b) => b.score - a.score);
}

const toEngineeringIssue = (candidate: CandidateIssue): MatchSuggestion['issue'] => ({
  key: candidate.key,
  summary: candidate.summary,
  projectName: candidate.projectName,
  status: candidate.status,
  statusCategory: candidate.statusCategory,
  assignee: candidate.assignee,
  priority: candidate.priority,
  updatedAt: candidate.updatedAt,
});

/** Fallback suggestions built from keyword scores alone. */
export function keywordSuggestions(scores: KeywordScore[]): MatchSuggestion[] {
  return scores
    .filter(({ score }) => score >= MIN_KEYWORD_SCORE)
    .slice(0, MAX_KEYWORD_SUGGESTIONS)
    .map(({ candidate, score, sharedTerms }) => {
      const signals = sharedTerms.slice(0, 6);
      return {
        issue: toEngineeringIssue(candidate),
        confidence: Math.min(MAX_KEYWORD_CONFIDENCE, score),
        relationship: 'possibly_related' as const,
        explanation: `Shares ${signals.length === 1 ? 'the term' : 'terms'} with the ticket: ${signals.join(', ')}.`,
        matchedSignals: signals,
        differences: [
          'Based on word overlap only. It does not show that both describe the same failure, so read the issue before linking.',
        ],
      };
    });
}

export { toEngineeringIssue };
