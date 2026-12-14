import React from 'react';
import { Stack, Tag, TagGroup, Text } from '@forge/react';
import type { MatchSuggestion } from '../../shared/types';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

export const ExplanationSection = ({ suggestion }: { suggestion: MatchSuggestion | null }) => (
  <SectionCard title="Match explanation">
    {!suggestion ? (
      <Placeholder>The reason a suggestion matched will appear here.</Placeholder>
    ) : (
      <Stack space="space.100">
        <Text>{suggestion.explanation}</Text>
        <TagGroup>
          {suggestion.matchedSignals.map((signal) => (
            <Tag key={signal} text={signal} />
          ))}
        </TagGroup>
      </Stack>
    )}
  </SectionCard>
);
