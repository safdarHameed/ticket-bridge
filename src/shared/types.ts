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

/** One suggested match produced by the matching service. */
export interface MatchSuggestion {
  issue: EngineeringIssue;
  /** 0–1. Rendered as a percentage. */
  confidence: number;
  /** Human-readable reason the issue was suggested. */
  explanation: string;
  /** Short tags describing what matched (keywords, component, error code, ...). */
  matchedSignals: string[];
}

/** Result of running "Analyze Ticket". */
export interface AnalysisResult {
  ticket: SupportTicket;
  suggestions: MatchSuggestion[];
  analyzedAt: string; // ISO 8601
  /** Where suggestions came from. Only 'mock' exists today. */
  source: 'mock' | 'ai';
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
