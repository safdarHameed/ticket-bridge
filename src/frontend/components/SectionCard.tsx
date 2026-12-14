/** Reusable bordered card with a title — every dashboard section uses it. */
import React from 'react';
import { Box, Heading, Inline, Stack, xcss } from '@forge/react';

const cardStyle = xcss({
  borderColor: 'color.border',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  borderRadius: 'border.radius',
  padding: 'space.200',
  backgroundColor: 'elevation.surface',
});

interface SectionCardProps {
  title: string;
  /** Optional element shown on the right of the title (badge, lozenge...). */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

export const SectionCard = ({ title, aside, children }: SectionCardProps) => (
  <Box xcss={cardStyle}>
    <Stack space="space.150">
      <Inline spread="space-between" alignBlock="center">
        <Heading size="xsmall">{title}</Heading>
        {aside}
      </Inline>
      {children}
    </Stack>
  </Box>
);
