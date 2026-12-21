/**
 * Backend resolvers — the functions the frontend calls with `invoke(...)`.
 *
 * Each resolver receives `{ payload, context }`:
 *   - payload: data sent by the frontend (validate it — never trust the client)
 *   - context: provided by Forge (trusted): accountId, the issue the panel is on, etc.
 *
 * Resolvers should stay thin: validate input, call a service, return a result.
 * Business logic lives in ../services.
 */
import { makeResolver, type Request } from '@forge/resolver';
import type { ActionResult, ResolverDefinitions, TargetIssuePayload } from '../../shared/types';
import { getSupportTicket } from '../services/jiraService';
import { findMatches } from '../services/matchingService';

/** Jira issue keys look like "ENG-123". */
const ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]+-\d+$/;

/** The issue the panel is rendered on. Comes from Forge's context, so it can't be spoofed. */
function getContextIssueKey(context: Request['context']): string {
  const key: unknown = context?.extension?.issue?.key;
  if (typeof key !== 'string') {
    throw new Error('TicketBridge must be opened from a Jira issue.');
  }
  return key;
}

function requireTargetIssueKey(payload: TargetIssuePayload | undefined): string {
  const key = payload?.targetIssueKey?.trim().toUpperCase();
  if (!key || !ISSUE_KEY_PATTERN.test(key)) {
    throw new Error('A valid target issue key (e.g. ENG-123) is required.');
  }
  return key;
}

export const handler = makeResolver<ResolverDefinitions>({
  /** The support ticket the panel is open on. */
  getCurrentTicket: ({ context }) => getSupportTicket(getContextIssueKey(context)),

  /** "Analyze Ticket": find engineering issues that match the support ticket. */
  analyzeTicket: async ({ context }) => {
    const issueKey = getContextIssueKey(context);
    console.log(`[analyzeTicket] analyzing ${issueKey}`);

    const ticket = await getSupportTicket(issueKey);
    const result = await findMatches(ticket);
    console.log(
      `[analyzeTicket] ${issueKey}: ${result.verdict} via ${result.source}, ` +
        `${result.suggestions.length} suggestion(s) from ${result.candidatesConsidered} candidate(s)`,
    );

    return { ...result, ticket, analyzedAt: new Date().toISOString() };
  },

  /** Link the support ticket to a suggested engineering issue. */
  linkIssue: ({ payload, context }): ActionResult => {
    const supportKey = getContextIssueKey(context);
    const targetKey = requireTargetIssueKey(payload);
    console.log(`[linkIssue] ${supportKey} -> ${targetKey} (mock)`);

    // TODO(jira): `await jiraService.createIssueLink(supportKey, targetKey)`.
    return { success: true, message: `Mock: would link ${supportKey} to ${targetKey}.` };
  },

  /** Post a comment on the support ticket referencing the engineering issue. */
  addComment: ({ payload, context }): ActionResult => {
    const supportKey = getContextIssueKey(context);
    const targetKey = requireTargetIssueKey(payload);
    console.log(`[addComment] on ${supportKey} about ${targetKey} (mock)`);

    // TODO(jira): `await jiraService.addComment(supportKey, <text>)`.
    // TODO(automation): optionally notify the engineering assignee / transition the ticket.
    return {
      success: true,
      message: `Mock: would comment on ${supportKey}: "Tracked in engineering issue ${targetKey}."`,
    };
  },
});
