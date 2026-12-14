/** Muted text shown in a section before there is data for it. */
import React from 'react';
import { Text } from '@forge/react';

export const Placeholder = ({ children }: { children: React.ReactNode }) => (
  <Text color="color.text.subtlest">{children}</Text>
);
