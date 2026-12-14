/**
 * Backend entry point. manifest.yml points the `resolver` function at `index.handler`,
 * so every backend function must be exported from here.
 */
export { handler } from './backend/resolvers';
