/**
 * Matching service — finds engineering issues that likely explain a support ticket.
 *
 * Today it returns mock suggestions. The interface (`findMatches`) is what the rest of
 * the app depends on, so the implementation can be replaced without touching the UI.
 */
import type { MatchSuggestion, SupportTicket } from '../../shared/types';
import { MOCK_SUGGESTIONS } from '../mocks/mockData';

export async function findMatches(_ticket: SupportTicket): Promise<MatchSuggestion[]> {
  // TODO(ai): Implement real matching. Suggested approach:
  //   1. Fetch candidates with jiraService.searchEngineeringIssues(<JQL for eng projects>).
  //   2. Send the ticket + candidates to an AI model (key stored with
  //      `forge variables set --encrypt AI_API_KEY ...`, egress domain declared in
  //      manifest.yml under permissions.external.fetch.backend).
  //   3. Map the model output to MatchSuggestion[] (confidence 0–1 + explanation).
  //   4. Consider caching results per ticket in Forge storage to save tokens.
  return [...MOCK_SUGGESTIONS].sort((a, b) => b.confidence - a.confidence);
}
