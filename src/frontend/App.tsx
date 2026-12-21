/**
 * TicketBridge dashboard — composed from presentational section components.
 * State and backend calls live in hooks/useTicketBridge.ts.
 */
import React from 'react';
import { Inline, Lozenge, LoadingButton, SectionMessage, Stack, Text } from '@forge/react';
import { ActionsSection } from './components/ActionsSection';
import { ConfidenceSection } from './components/ConfidenceSection';
import { CurrentTicketSection } from './components/CurrentTicketSection';
import { ExplanationSection } from './components/ExplanationSection';
import { IssueDetailsSection } from './components/IssueDetailsSection';
import { SuggestionsSection } from './components/SuggestionsSection';
import { VerdictSection } from './components/VerdictSection';
import { useTicketBridge } from './hooks/useTicketBridge';
import { formatRelativeTime } from './utils/format';

export const App = () => {
  const tb = useTicketBridge();

  return (
    <Stack space="space.200">
      {/* Header: data source + primary action */}
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.100" alignBlock="center">
          {tb.analysis && (
            <Lozenge appearance={tb.analysis.source === 'ai' ? 'new' : 'moved'} isBold>
              {tb.analysis.source === 'ai' ? 'AI match' : 'Keyword match'}
            </Lozenge>
          )}
          {tb.analysis && <Text size="small">Analyzed {formatRelativeTime(tb.analysis.analyzedAt)}</Text>}
        </Inline>
        <LoadingButton
          appearance="primary"
          isLoading={tb.isAnalyzing}
          isDisabled={tb.isLoadingTicket}
          onClick={tb.analyze}
        >
          {tb.analysis ? 'Re-analyze' : 'Analyze Ticket'}
        </LoadingButton>
      </Inline>

      {tb.error && (
        <SectionMessage appearance="error" title="Something went wrong">
          <Text>{tb.error}</Text>
        </SectionMessage>
      )}

      {tb.analysis && <VerdictSection analysis={tb.analysis} />}

      <CurrentTicketSection ticket={tb.ticket} isLoading={tb.isLoadingTicket} />
      <SuggestionsSection
        suggestions={tb.analysis?.suggestions ?? null}
        selectedKey={tb.selected?.issue.key ?? null}
        onSelect={tb.selectSuggestion}
      />
      <ConfidenceSection suggestion={tb.selected} />
      <IssueDetailsSection suggestion={tb.selected} />
      <ExplanationSection suggestion={tb.selected} />
      <ActionsSection
        suggestion={tb.selected}
        pendingAction={tb.pendingAction}
        feedback={tb.feedback}
        onAction={tb.runAction}
      />
    </Stack>
  );
};
