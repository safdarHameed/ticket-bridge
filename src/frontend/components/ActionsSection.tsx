import React from 'react';
import { ButtonGroup, LoadingButton, SectionMessage, Stack, Text } from '@forge/react';
import type { MatchSuggestion } from '../../shared/types';
import type { ActionFeedback, ActionKind } from '../hooks/useTicketBridge';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

interface Props {
  suggestion: MatchSuggestion | null;
  pendingAction: ActionKind | null;
  feedback: ActionFeedback | null;
  onAction: (kind: ActionKind, targetIssueKey: string) => void;
}

export const ActionsSection = ({ suggestion, pendingAction, feedback, onAction }: Props) => (
  <SectionCard title="Actions">
    <Stack space="space.150">
      {suggestion ? (
        <Text>
          Apply to <Text as="strong">{suggestion.issue.key}</Text>:
        </Text>
      ) : (
        <Placeholder>Select a suggestion to link it or add a comment.</Placeholder>
      )}
      <ButtonGroup label="TicketBridge actions">
        <LoadingButton
          appearance="primary"
          isDisabled={!suggestion || pendingAction !== null}
          isLoading={pendingAction === 'link'}
          onClick={() => suggestion && onAction('link', suggestion.issue.key)}
        >
          Link Issue
        </LoadingButton>
        <LoadingButton
          isDisabled={!suggestion || pendingAction !== null}
          isLoading={pendingAction === 'comment'}
          onClick={() => suggestion && onAction('comment', suggestion.issue.key)}
        >
          Add Comment
        </LoadingButton>
      </ButtonGroup>
      {feedback && (
        <SectionMessage appearance={feedback.appearance}>
          <Text>{feedback.message}</Text>
        </SectionMessage>
      )}
    </Stack>
  </SectionCard>
);
