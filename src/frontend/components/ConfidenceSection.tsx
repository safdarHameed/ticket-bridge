import React from 'react';
import { Inline, Lozenge, ProgressBar, Stack, Text } from '@forge/react';
import type { MatchSuggestion } from '../../shared/types';
import { confidenceLevel, formatPercent } from '../utils/format';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

export const ConfidenceSection = ({ suggestion }: { suggestion: MatchSuggestion | null }) => {
  if (!suggestion) {
    return (
      <SectionCard title="Match confidence">
        <Placeholder>Select a suggestion to see its confidence score.</Placeholder>
      </SectionCard>
    );
  }
  const level = confidenceLevel(suggestion.confidence);
  return (
    <SectionCard title="Match confidence" aside={<Lozenge appearance={level.appearance}>{level.label}</Lozenge>}>
      <Stack space="space.100">
        <Inline spread="space-between">
          <Text>{suggestion.issue.key}</Text>
          <Text weight="bold">{formatPercent(suggestion.confidence)}</Text>
        </Inline>
        <ProgressBar
          value={suggestion.confidence}
          appearance={level.label === 'High' ? 'success' : 'default'}
          ariaLabel={`Match confidence ${formatPercent(suggestion.confidence)}`}
        />
      </Stack>
    </SectionCard>
  );
};
