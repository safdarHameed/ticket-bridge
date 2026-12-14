import React from 'react';
import { Inline, Lozenge, Stack, Text } from '@forge/react';
import type { MatchSuggestion } from '../../shared/types';
import { formatRelativeTime, statusAppearance } from '../utils/format';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

/** Status + assignee of the selected engineering issue. */
export const IssueDetailsSection = ({ suggestion }: { suggestion: MatchSuggestion | null }) => (
  <SectionCard title="Issue status and assignee">
    {!suggestion ? (
      <Placeholder>Select a suggestion to see its status and assignee.</Placeholder>
    ) : (
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Text>Status:</Text>
          <Lozenge appearance={statusAppearance(suggestion.issue.statusCategory)}>
            {suggestion.issue.status}
          </Lozenge>
        </Inline>
        {/* TODO(jira): store assignee accountId and render <User accountId=... /> instead of a name. */}
        <Text>Assignee: {suggestion.issue.assignee ?? 'Unassigned'}</Text>
        <Text>Priority: {suggestion.issue.priority}</Text>
        <Text size="small">Updated {formatRelativeTime(suggestion.issue.updatedAt)}</Text>
      </Stack>
    )}
  </SectionCard>
);
