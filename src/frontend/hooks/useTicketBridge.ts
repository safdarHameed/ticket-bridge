/**
 * All panel state and backend calls live here, so components stay presentational.
 */
import { useCallback, useEffect, useState } from 'react';
import type { AnalysisResult, MatchSuggestion, SupportTicket } from '../../shared/types';
import { invokeResolver, toErrorMessage } from '../api';

export type ActionKind = 'link' | 'comment';

export interface ActionFeedback {
  appearance: 'success' | 'error';
  message: string;
}

export function useTicketBridge() {
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [isLoadingTicket, setIsLoadingTicket] = useState(true);

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<ActionKind | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load the support ticket once when the panel opens.
  useEffect(() => {
    invokeResolver('getCurrentTicket')
      .then(setTicket)
      .catch((e: unknown) => setError(toErrorMessage(e)))
      .finally(() => setIsLoadingTicket(false));
  }, []);

  const analyze = useCallback(async () => {
    setIsAnalyzing(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await invokeResolver('analyzeTicket');
      setAnalysis(result);
      setTicket(result.ticket);
      // Pre-select the best match so the detail sections are populated.
      setSelectedKey(result.suggestions[0]?.issue.key ?? null);
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const runAction = useCallback(async (kind: ActionKind, targetIssueKey: string) => {
    setPendingAction(kind);
    setFeedback(null);
    try {
      const resolverName = kind === 'link' ? 'linkIssue' : 'addComment';
      const result = await invokeResolver(resolverName, { targetIssueKey });
      setFeedback({ appearance: result.success ? 'success' : 'error', message: result.message });
    } catch (e) {
      setFeedback({ appearance: 'error', message: toErrorMessage(e) });
    } finally {
      setPendingAction(null);
    }
  }, []);

  const selected: MatchSuggestion | null =
    analysis?.suggestions.find((s) => s.issue.key === selectedKey) ?? null;

  return {
    ticket,
    isLoadingTicket,
    analysis,
    isAnalyzing,
    selected,
    selectSuggestion: setSelectedKey,
    analyze,
    runAction,
    pendingAction,
    feedback,
    error,
  };
}
