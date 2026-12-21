/**
 * Converts Atlassian Document Format (the JSON Jira uses for descriptions and comments)
 * to plain text, for display and as AI input.
 * ADF reference: https://developer.atlassian.com/cloud/jira/platform/apis/document/structure/
 */

interface AdfNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: unknown[];
}

/** Nodes that end a line, so their text does not run into the next block. */
const BLOCK_TYPES = new Set([
  'paragraph',
  'heading',
  'blockquote',
  'codeBlock',
  'listItem',
  'tableRow',
  'rule',
  'panel',
  'mediaSingle',
  'decisionItem',
  'taskItem',
]);

const attrText = (attrs: Record<string, unknown> | undefined, ...names: string[]): string => {
  for (const name of names) {
    const value = attrs?.[name];
    if (typeof value === 'string' && value) return value;
  }
  return '';
};

function render(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const { type, text, attrs, content } = node as AdfNode;

  if (type === 'text') return text ?? '';
  if (type === 'hardBreak') return '\n';
  if (type === 'mention' || type === 'emoji' || type === 'status') return attrText(attrs, 'text', 'shortName');
  if (type === 'inlineCard' || type === 'blockCard') return attrText(attrs, 'url');
  if (type === 'date') return attrText(attrs, 'timestamp');

  const inner = Array.isArray(content) ? content.map(render).join(type === 'tableRow' ? ' | ' : '') : '';
  return type && BLOCK_TYPES.has(type) ? `${inner}\n` : inner;
}

/** Jira returns `null` for an empty description, and a plain string on some older fields. */
export function adfToText(document: unknown): string {
  if (typeof document === 'string') return document.trim();
  return render(document)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
