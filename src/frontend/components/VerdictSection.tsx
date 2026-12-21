/** The outcome of an analysis at a glance: confident match, judgement call, or not enough evidence. */
import React from 'react';
import { SectionMessage, Stack, Text } from '@forge/react';
import type { AnalysisResult, AnalysisVerdict } from '../../shared/types';
import { formatPercent } from '../utils/format';

const APPEARANCE: Record<AnalysisVerdict, 'success' | 'warning' | 'information'> = {
  match: 'success',
  uncertain: 'warning',
  no_match: 'information',
};

function title({ verdict, suggestions }: AnalysisResult): string {
  const best = suggestions[0];
  if (verdict === 'match' && best) return `Likely match: ${best.issue.key} (${formatPercent(best.confidence)})`;
  if (verdict === 'uncertain') return 'Possible match. Needs your judgement';
  return 'Not enough evidence for a match';
}

export const VerdictSection = ({ analysis }: { analysis: AnalysisResult }) => (
  <Stack space="space.100">
    <SectionMessage appearance={APPEARANCE[analysis.verdict]} title={title(analysis)}>
      <Stack space="space.100">
        <Text>{analysis.assessment}</Text>
        {analysis.missingInformation && (
          <Text>
            <Text as="strong">Worth asking the customer: </Text>
            {analysis.missingInformation}
          </Text>
        )}
        <Text size="small">
          {`Compared with ${analysis.candidatesConsidered} engineering issue${analysis.candidatesConsidered === 1 ? '' : 's'}.`}
        </Text>
      </Stack>
    </SectionMessage>
    {analysis.notice && (
      <SectionMessage appearance={analysis.source === 'keyword' ? 'warning' : 'information'}>
        <Text>{analysis.notice}</Text>
      </SectionMessage>
    )}
  </Stack>
);
