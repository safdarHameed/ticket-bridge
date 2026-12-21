import React from 'react';
import { Box, Button, Inline, Lozenge, Stack, Strong, Text, xcss } from '@forge/react';
import type { MatchSuggestion } from '../../shared/types';
import { confidenceLevel, formatPercent } from '../utils/format';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

const rowStyle = xcss({
  paddingBlock: 'space.100',
  borderBottomColor: 'color.border',
  borderBottomStyle: 'solid',
  borderBottomWidth: 'border.width',
});

interface Props {
  suggestions: MatchSuggestion[] | null;
  selectedKey: string | null;
  onSelect: (issueKey: string) => void;
}

export const SuggestionsSection = ({ suggestions, selectedKey, onSelect }: Props) => (
  <SectionCard
    title="Suggested engineering issues"
    aside={suggestions && <Lozenge>{`${suggestions.length} found`}</Lozenge>}
  >
    {!suggestions && <Placeholder>Click "Analyze Ticket" to find matching engineering issues.</Placeholder>}
    {suggestions?.length === 0 && <Placeholder>No engineering issue is close enough to suggest.</Placeholder>}
    {suggestions?.map(({ issue, confidence }) => {
      const level = confidenceLevel(confidence);
      const isSelected = issue.key === selectedKey;
      return (
        <Box key={issue.key} xcss={rowStyle}>
          <Inline spread="space-between" alignBlock="center" space="space.100">
            <Stack space="space.050">
              <Text>
                <Strong>{issue.key}</Strong> · {issue.summary}
              </Text>
              <Inline space="space.100" alignBlock="center">
                <Lozenge appearance={level.appearance}>{`${formatPercent(confidence)} ${level.label}`}</Lozenge>
                <Text size="small">{issue.projectName}</Text>
              </Inline>
            </Stack>
            <Button
              appearance={isSelected ? 'primary' : 'default'}
              isSelected={isSelected}
              onClick={() => onSelect(issue.key)}
            >
              {isSelected ? 'Selected' : 'View'}
            </Button>
          </Inline>
        </Box>
      );
    })}
  </SectionCard>
);
