/**
 * Mock data used until real Jira search and AI matching are implemented.
 * Delete this file once `matchingService` and `jiraService` are fully wired up.
 */
import type { MatchSuggestion, SupportTicket } from '../../shared/types';

/** Builds a fake support ticket that uses the real issue key the panel is open on. */
export const buildMockSupportTicket = (issueKey: string): SupportTicket => ({
  key: issueKey,
  summary: 'Customers cannot complete checkout — payment page times out',
  description:
    'Since this morning several customers report that clicking "Pay now" spins for ~30s ' +
    'and then shows "Something went wrong (ERR_GATEWAY_504)". Happens on web and mobile.',
  reporter: 'Jamie Customer',
  priority: 'High',
  status: 'Waiting for support',
  statusCategory: 'new',
  createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
});

export const MOCK_SUGGESTIONS: MatchSuggestion[] = [
  {
    issue: {
      key: 'ENG-1042',
      summary: 'Payment gateway returns 504 under load after v3.8 deploy',
      projectName: 'Payments Platform',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      assignee: 'Priya Sharma',
      priority: 'Highest',
      updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
    confidence: 0.92,
    explanation:
      'Same error code (ERR_GATEWAY_504) and symptom (checkout timeout). The engineering ' +
      'issue was opened shortly before the first customer reports.',
    matchedSignals: ['ERR_GATEWAY_504', 'checkout', 'timeout', 'payments'],
  },
  {
    issue: {
      key: 'ENG-987',
      summary: 'Intermittent latency spikes in checkout service',
      projectName: 'Web Storefront',
      status: 'To Do',
      statusCategory: 'new',
      assignee: null,
      priority: 'Medium',
      updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    confidence: 0.64,
    explanation:
      'Describes slow checkout requests, but mentions no gateway errors. Possibly related ' +
      'or a contributing factor.',
    matchedSignals: ['checkout', 'latency'],
  },
  {
    issue: {
      key: 'ENG-812',
      summary: 'Mobile app shows generic error on network failure',
      projectName: 'Mobile',
      status: 'Done',
      statusCategory: 'done',
      assignee: 'Alex Chen',
      priority: 'Low',
      updatedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    },
    confidence: 0.31,
    explanation: 'Only the "Something went wrong" message overlaps. Already resolved — unlikely cause.',
    matchedSignals: ['error message', 'mobile'],
  },
];
