import React from 'react';
import { Lozenge, Stack, Tag, TagGroup, Text } from '@forge/react';
import type { MatchSuggestion } from '../../shared/types';
import { relationshipLozenge } from '../utils/format';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

export const ExplanationSection = ({ suggestion }: { suggestion: MatchSuggestion | null }) => (
  <SectionCard title="Match explanation">
    {!suggestion ? (
      <Placeholder>The reason a suggestion matched will appear here.</Placeholder>
    ) : (
      <Stack space="space.100">
        <Lozenge appearance={relationshipLozenge(suggestion.relationship).appearance}>
          {relationshipLozenge(suggestion.relationship).label}
        </Lozenge>
        <Text>{suggestion.explanation}</Text>
        {suggestion.matchedSignals.length > 0 && (
          <TagGroup>
            {suggestion.matchedSignals.map((signal) => (
              <Tag key={signal} text={signal} />
            ))}
          </TagGroup>
        )}
        {suggestion.differences.length > 0 && (
          <Stack space="space.050">
            <Text weight="bold">What doesn't line up</Text>
            {suggestion.differences.map((difference) => (
              <Text key={difference}>• {difference}</Text>
            ))}
          </Stack>
        )}
      </Stack>
    )}
  </SectionCard>
);
