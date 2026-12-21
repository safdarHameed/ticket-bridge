/**
 * Shared types — the contract between the frontend (UI Kit) and backend (resolvers).
 *
 * Keep this file free of runtime imports from @forge/api or @forge/bridge so it can be
 * bundled into both sides safely.
 */

/** Jira status category keys, used to colour status lozenges. */
export type StatusCategory = 'new' | 'indeterminate' | 'done';

/** The customer-facing Jira Service Management request the panel is opened on. */
export interface SupportTicket {
  key: string;
  summary: string;
  /** Plain text (converted from Jira's ADF). */
  description: string;
  reporter: string;
  priority: string;
  status: string;
  statusCategory: StatusCategory;
  createdAt: string; // ISO 8601
}

/** An engineering Jira issue that may be the root cause of a support ticket. */
export interface EngineeringIssue {
  key: string;
  summary: string;
  projectName: string;
  status: string;
  statusCategory: StatusCategory;
  assignee: string | null;
  priority: string;
  updatedAt: string; // ISO 8601
}

/**
 * How a suggested issue relates to the support ticket.
 *  - same_problem:     fixing the issue would plausibly resolve what the customer saw
 *  - possibly_related: same area and a compatible failure, but not confirmed
 *  - lookalike:        shares a feature or wording, but describes a different failure
 */
export type MatchRelationship = 'same_problem' | 'possibly_related' | 'lookalike';

/** One suggested match produced by the matching service. */
export interface MatchSuggestion {
  issue: EngineeringIssue;
  /** 0–1. Rendered as a percentage. */
  confidence: number;
  relationship: MatchRelationship;
  /** Human-readable reason the issue was suggested. */
  explanation: string;
  /** Short tags describing what matched (keywords, component, error code, ...). */
  matchedSignals: string[];
  /** What does not line up, or what is unconfirmed. Empty when nothing stands out. */
  differences: string[];
}

/**
 * Overall outcome of an analysis.
 *  - match:     one issue is a confident match
 *  - uncertain: there are plausible candidates, but the agent has to judge
 *  - no_match:  not enough evidence to suggest any issue
 */
export type AnalysisVerdict = 'match' | 'uncertain' | 'no_match';

/** Result of running "Analyze Ticket". */
export interface AnalysisResult {
  ticket: SupportTicket;
  /** Sorted by confidence, best first. */
  suggestions: MatchSuggestion[];
  verdict: AnalysisVerdict;
  /** One or two sentences summarising the outcome for the agent. */
  assessment: string;
  /** Detail from the customer that would settle an uncertain result, if any. */
  missingInformation: string | null;
  /** How many engineering issues were compared against the ticket. */
  candidatesConsidered: number;
  analyzedAt: string; // ISO 8601
  /** 'ai' = Forge LLM matching. 'keyword' = word-overlap fallback when AI is unavailable. */
  source: 'ai' | 'keyword';
  /** Set when something degraded the result (e.g. AI unavailable). */
  notice: string | null;
}

/** Generic response for actions such as linking issues or adding comments. */
export interface ActionResult {
  success: boolean;
  message: string;
}

/** Payload for actions that target a suggested engineering issue. */
export interface TargetIssuePayload {
  targetIssueKey: string;
}

/**
 * Resolver contract: every backend function the frontend can `invoke`, written as
 * `(payload) => result`. It is used with Forge's typed helpers:
 *   - backend:  makeResolver<ResolverDefinitions>({...})  (@forge/resolver)
 *   - frontend: makeInvoke<ResolverDefinitions>()         (@forge/bridge)
 * so a mismatch between what the UI sends and what the backend expects is a compile error.
 *
 * Adding a resolver? Add its signature here first, then implement it in
 * src/backend/resolvers/index.ts.
 */
// A `type` alias (not an interface) is required so it satisfies Forge's
// `Definitions` record constraint.
export type ResolverDefinitions = {
  getCurrentTicket: () => SupportTicket;
  analyzeTicket: () => AnalysisResult;
  linkIssue: (payload: TargetIssuePayload) => ActionResult;
  addComment: (payload: TargetIssuePayload) => ActionResult;
};
