/**
 * Typed bridge to the backend. `invokeResolver('analyzeTicket')` is checked against
 * ResolverDefinitions in src/shared/types.ts — wrong names or payloads fail to compile.
 */
import { makeInvoke } from '@forge/bridge';
import type { ResolverDefinitions } from '../shared/types';

export const invokeResolver = makeInvoke<ResolverDefinitions>();

/** Turn anything thrown by invoke() into a readable message for the UI. */
export const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Unexpected error. Check `forge logs` for details.';
