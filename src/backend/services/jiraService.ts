/**
 * Jira REST API integration layer.
 *
 * All Jira calls go through this file so resolvers stay small and the API surface is
 * easy to test and swap. Requests use `asUser()`, so Jira enforces the permissions of
 * the person viewing the panel: an agent is only ever shown issues they may see.
 *
 * REST docs: https://developer.atlassian.com/cloud/jira/platform/rest/v3/
 */
import api, { route } from '@forge/api';
import type { EngineeringIssue, StatusCategory, SupportTicket } from '../../shared/types';
import { adfToText } from '../utils/adf';

/** Minimal shape of the Jira issue fields we request. */
interface JiraIssueResponse {
  key: string;
  fields: {
    summary: string;
    description?: unknown; // Atlassian Document Format (ADF)
    reporter?: { displayName: string } | null;
    assignee?: { displayName: string } | null;
    priority?: { name: string } | null;
    status: { name: string; statusCategory: { key: string } };
    project?: { name: string };
    issuetype?: { name: string } | null;
    labels?: string[];
    components?: { name: string }[];
    created: string;
    updated: string;
  };
}

/**
 * An engineering issue plus the text the matcher needs. Kept out of `shared/types` so
 * descriptions of every candidate are not sent to the browser.
 */
export interface CandidateIssue extends EngineeringIssue {
  description: string;
  issueType: string;
  labels: string[];
  components: string[];
}

const ISSUE_FIELDS =
  'summary,description,reporter,assignee,priority,status,project,issuetype,labels,components,created,updated';

/** Jira's limit for one page of the JQL search endpoint when fields are requested. */
const MAX_PAGE_SIZE = 100;

const toStatusCategory = (key: string): StatusCategory =>
  key === 'done' || key === 'indeterminate' ? key : 'new';

async function ensureOk(response: Response, action: string): Promise<void> {
  if (!response.ok) {
    const body = await response.text();
    console.error(`[jiraService] ${action} failed: ${response.status} ${body}`);
    throw new Error(`${action} failed (HTTP ${response.status})`);
  }
}

/** Load the support ticket the panel is opened on. */
export async function getSupportTicket(issueKey: string): Promise<SupportTicket> {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS}`);
  await ensureOk(response as unknown as Response, `Load issue ${issueKey}`);
  const { key, fields } = (await response.json()) as JiraIssueResponse;

  return {
    key,
    summary: fields.summary,
    description: adfToText(fields.description),
    reporter: fields.reporter?.displayName ?? 'Unknown',
    priority: fields.priority?.name ?? 'None',
    status: fields.status.name,
    statusCategory: toStatusCategory(fields.status.statusCategory.key),
    createdAt: fields.created,
  };
}

/**
 * Search engineering issues as candidates for matching.
 * Example JQL: `project in (ENG, PAY) AND statusCategory != Done ORDER BY updated DESC`
 */
export async function searchEngineeringIssues(jql: string, maxResults = 50): Promise<CandidateIssue[]> {
  const response = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jql,
      maxResults: Math.min(maxResults, MAX_PAGE_SIZE),
      fields: ISSUE_FIELDS.split(','),
    }),
  });
  await ensureOk(response as unknown as Response, 'Search issues');
  const { issues } = (await response.json()) as { issues?: JiraIssueResponse[] };

  return (issues ?? []).map(({ key, fields }) => ({
    key,
    summary: fields.summary,
    projectName: fields.project?.name ?? '',
    status: fields.status.name,
    statusCategory: toStatusCategory(fields.status.statusCategory.key),
    assignee: fields.assignee?.displayName ?? null,
    priority: fields.priority?.name ?? 'None',
    updatedAt: fields.updated,
    description: adfToText(fields.description),
    issueType: fields.issuetype?.name ?? '',
    labels: fields.labels ?? [],
    components: (fields.components ?? []).map((component) => component.name),
  }));
}

/** Link the support ticket to an engineering issue ("relates to"). */
export async function createIssueLink(supportKey: string, engineeringKey: string): Promise<void> {
  const response = await api.asUser().requestJira(route`/rest/api/3/issueLink`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: { name: 'Relates' }, // TODO(jira): make link type configurable per site
      inwardIssue: { key: supportKey },
      outwardIssue: { key: engineeringKey },
    }),
  });
  await ensureOk(response as unknown as Response, 'Create issue link');
}

/**
 * Add a plain-text comment to an issue (converted to minimal ADF). In Jira Service
 * Management it is an internal note, so customers never see engineering issue keys.
 */
export async function addInternalComment(issueKey: string, text: string): Promise<void> {
  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      body: {
        type: 'doc',
        version: 1,
        content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
      },
      properties: [{ key: 'sd.public.comment', value: { internal: true } }],
    }),
  });
  await ensureOk(response as unknown as Response, `Add comment to ${issueKey}`);
}
