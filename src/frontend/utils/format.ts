/** Small presentation helpers shared by components. */
import type { StatusCategory } from '../../shared/types';

export type LozengeAppearance = 'default' | 'inprogress' | 'success' | 'removed' | 'moved' | 'new';

export const statusAppearance = (category: StatusCategory): LozengeAppearance =>
  ({ new: 'default', indeterminate: 'inprogress', done: 'success' } as const)[category];

export type ConfidenceLevel = { label: 'High' | 'Medium' | 'Low'; appearance: LozengeAppearance };

/** Thresholds are a product decision — tune once real AI scores exist. */
export const confidenceLevel = (confidence: number): ConfidenceLevel => {
  if (confidence >= 0.8) return { label: 'High', appearance: 'success' };
  if (confidence >= 0.5) return { label: 'Medium', appearance: 'moved' };
  return { label: 'Low', appearance: 'removed' };
};

export const formatPercent = (value: number): string => `${Math.round(value * 100)}%`;

/** "5 minutes ago" style relative time. */
export const formatRelativeTime = (iso: string): string => {
  const diffMinutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  const hours = Math.round(diffMinutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
};
