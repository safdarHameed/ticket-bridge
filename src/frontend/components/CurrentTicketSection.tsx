import React from 'react';
import { Inline, Lozenge, Spinner, Stack, Strong, Text } from '@forge/react';
import type { SupportTicket } from '../../shared/types';
import { formatRelativeTime, statusAppearance, truncate } from '../utils/format';
import { Placeholder } from './Placeholder';
import { SectionCard } from './SectionCard';

interface Props {
  ticket: SupportTicket | null;
  isLoading: boolean;
}

export const CurrentTicketSection = ({ ticket, isLoading }: Props) => (
  <SectionCard
    title="Current support ticket"
    aside={ticket && <Lozenge appearance={statusAppearance(ticket.statusCategory)}>{ticket.status}</Lozenge>}
  >
    {isLoading && <Spinner size="small" label="Loading ticket" />}
    {!isLoading && !ticket && <Placeholder>Ticket details unavailable.</Placeholder>}
    {ticket && (
      <Stack space="space.100">
        <Text>
          <Strong>{ticket.key}</Strong> · {ticket.summary}
        </Text>
        {ticket.description && <Text>{truncate(ticket.description, 300)}</Text>}
        <Inline space="space.200" shouldWrap>
          <Text size="small">Reporter: {ticket.reporter}</Text>
          <Text size="small">Priority: {ticket.priority}</Text>
          <Text size="small">Created {formatRelativeTime(ticket.createdAt)}</Text>
        </Inline>
      </Stack>
    )}
  </SectionCard>
);
