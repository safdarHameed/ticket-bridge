# TicketBridge

**AI-assisted matching of customer support tickets to engineering Jira issues.**

TicketBridge is an [Atlassian Forge](https://developer.atlassian.com/platform/forge/) app for
Jira Service Management. When a support agent opens a customer request, the **TicketBridge**
issue panel analyzes it and suggests engineering issues that probably describe the same
problem, with a confidence score and an explanation. The agent can then link the issues or
post a comment without leaving the ticket.

> **Status: hackathon build.** Finding, matching and explaining are live: the panel reads the
> real ticket, searches real engineering issues and asks Claude (through Forge LLMs) which one
> is the same problem. **Link Issue** and **Add Comment** still return mock messages. Look for
> `TODO(jira)` and `TODO(automation)` comments to see where to build next.

---

## Contents
- [Architecture](#architecture)
- [Folder structure](#folder-structure)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Development](#development)
- [Deploy & install](#deploy--install)
- [Scripts](#scripts)
- [Secrets & configuration](#secrets--configuration)
- [Roadmap / where to start](#roadmap--where-to-start)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)

---

## Architecture

```
 Jira issue view (JSM request)
 ┌──────────────────────────────────────────┐
 │  TicketBridge issue panel  (UI Kit)      │   src/frontend
 │  React + TypeScript, @forge/react        │
 │    useTicketBridge hook ── invokeResolver│
 └────────────────────┬─────────────────────┘
                      │ @forge/bridge  invoke()   (typed by src/shared/types.ts)
                      ▼
 ┌──────────────────────────────────────────┐
 │  Forge function "resolver"               │   src/backend
 │  resolvers/   – validate input, routing  │
 │  services/    – candidateService (find)  │
 │               – llmMatcher (match)       │
 │               – keywordMatcher (fallback)│
 │               – jiraService (REST API)   │
 └──────────┬─────────────────────┬─────────┘
            │ @forge/api          │ @forge/llm
            │ requestJira(asUser) │ chat()
            ▼                     ▼
   Jira Cloud REST API v3    Forge LLMs (Claude)
```

- **Frontend:** [UI Kit](https://developer.atlassian.com/platform/forge/ui-kit/). React
  components rendered natively by Jira. Only components from `@forge/react` can be used;
  plain HTML such as `<div>` won't render.
- **Backend:** Forge functions running on Atlassian's infrastructure. No server for us to host.
- **Typed contract:** `ResolverDefinitions` in `src/shared/types.ts` is shared by Forge's
  `makeResolver` (backend) and `makeInvoke` (frontend). If the UI and backend disagree on a
  name or payload, TypeScript fails to compile.
- **Permissions:** `read:jira-work` and `write:jira-work` (for linking and commenting later).
- **AI:** the `llm` module in `manifest.yml` gives the app Claude through
  [Forge LLMs](https://go.atlassian.com/forge-llms-api-reference/). It is hosted by Atlassian,
  so there is no API key to manage and no external egress.

### How a ticket is analysed
1. **Find** (`candidateService`): two Jira searches run as the viewing user and are merged: the
   100 most recently updated issues in scope, and issues containing the ticket's distinctive
   words. Scope is every project except the ticket's own, or the `ENGINEERING_JQL` variable.
   If more than 40 issues come back, the best keyword hits plus the 10 most recent are kept.
2. **Match** (`llmMatcher`): Claude classifies each plausible issue as *same problem*,
   *possibly related* or *lookalike* (same feature, different failure) with a confidence.
   Issue keys it returns are checked against the candidates; status and assignee always come
   from Jira.
3. **Explain** (`matchingService`): the result gets a verdict. **Match** needs a *same problem*
   issue at 80% or more. 50% to 80% is **uncertain** and the agent decides. Below that the
   panel says there is **not enough evidence**, and names the detail worth asking the customer for.

If the AI fails or takes longer than 18 s, `keywordMatcher` answers instead. Its results are
labelled "Keyword match", capped at 60% and never produce a **match** verdict.

### Panel sections
| Section | Source |
|---|---|
| Verdict banner | `matchingService` verdict + AI assessment |
| Current support ticket | `jiraService.getSupportTicket` |
| Suggested engineering issues | `matchingService.findMatches` |
| Match confidence | AI probability, capped by relationship |
| Issue status and assignee | Jira search results |
| Match explanation | AI explanation, matched signals, what doesn't line up |
| Link Issue / Add Comment | Mock message (next: `jiraService.createIssueLink` / `addComment`) |

---

## Folder structure

```
.
├── manifest.yml                 # Forge app config: modules, resources, scopes, app id
├── package.json                 # Dependencies + npm scripts
├── tsconfig.json                # TypeScript config (also used by the Forge bundler)
├── eslint.config.mjs            # ESLint (TypeScript + React hooks)
├── .env.example                 # Documented env vars (copy to .env; never commit .env)
├── .nvmrc                       # Node version (24)
├── CONTRIBUTING.md
└── src/
    ├── index.ts                 # Backend entry: exports `handler` (manifest: index.handler)
    ├── shared/
    │   └── types.ts             # Domain types + ResolverDefinitions contract
    ├── backend/
    │   ├── resolvers/index.ts   # getCurrentTicket, analyzeTicket, linkIssue, addComment
    │   ├── services/
    │   │   ├── jiraService.ts       # Jira REST API calls
    │   │   ├── candidateService.ts  # Find: which issues to compare against
    │   │   ├── llmMatcher.ts        # Match: prompt, Forge LLM call, response checks
    │   │   ├── keywordMatcher.ts    # Shortlisting + fallback when AI is unavailable
    │   │   └── matchingService.ts   # Orchestrates find → match → explain, sets the verdict
    │   └── utils/                   # adf.ts (ADF → text), text.ts (keyword extraction)
    └── frontend/
        ├── index.tsx            # Frontend entry (manifest: resources.main)
        ├── App.tsx              # Dashboard layout
        ├── api.ts               # Typed invoke helper
        ├── hooks/useTicketBridge.ts  # All panel state + backend calls
        ├── utils/format.ts      # Formatting / colour helpers
        └── components/          # Reusable, presentational sections
            ├── SectionCard.tsx
            ├── Placeholder.tsx
            ├── VerdictSection.tsx
            ├── CurrentTicketSection.tsx
            ├── SuggestionsSection.tsx
            ├── ConfidenceSection.tsx
            ├── IssueDetailsSection.tsx
            ├── ExplanationSection.tsx
            └── ActionsSection.tsx
```

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | **22.x or 24.x** | Forge doesn't support newer versions. `nvm use` reads `.nvmrc`. On Homebrew: `brew install node@24` and put `/opt/homebrew/opt/node@24/bin` first on your `PATH`. |
| Forge CLI | latest | `npm install -g @forge/cli` |
| Atlassian account | – | With an [API token](https://id.atlassian.com/manage-profile/security/api-tokens) |
| Atlassian cloud site | – | Free developer site: <https://go.atlassian.com/cloud-dev> (choose Jira / JSM) |

---

## Setup

```bash
git clone <repo-url> ticketbridge && cd ticketbridge
nvm use                     # or make sure `node -v` prints v22.x / v24.x
npm install
forge login                 # email + API token (interactive; run in a normal terminal)
```

Then choose **one** of these:

### A) Contribute to the shared team app (recommended)
The `app.id` in `manifest.yml` is the team's registered app. Ask the app owner to add you as
a contributor in the [Developer Console](https://developer.atlassian.com/console/myapps/)
(*Manage → Contributors*). After that you can deploy and tunnel with the commands below.

### B) Work on your own copy
```bash
forge register              # creates a new app under your account and rewrites app.id
```
⚠️ This changes `manifest.yml`. **Don't commit that change.** Running
`git update-index --skip-worktree manifest.yml` keeps it out of your commits. Undo it with
`--no-skip-worktree` when you need to commit real manifest changes.

---

## Development

```bash
npm run deploy              # first time: deploy to the development environment
forge install --site <your-site>.atlassian.net --product jira --environment development
npm run tunnel              # live development
```

While `forge tunnel` is running:
- Open any issue on your site → click **TicketBridge** under the issue title (the **Apps** button) → **Analyze Ticket**.
- Changes to `src/**` are picked up when you refresh the issue page. No deploy needed.
- `console.log` output from the backend appears in the tunnel terminal.
- After changing **`manifest.yml`**, stop the tunnel, run `npm run deploy`, then restart it.
- After adding **scopes or egress domains**, also run `forge install --upgrade ...`.

Before pushing, run:
```bash
npm run check               # typecheck + eslint + forge lint
```

---

## Deploy & install

| Environment | Deploy | Install / upgrade |
|---|---|---|
| development | `forge deploy -e development` | `forge install --site <site> --product jira -e development` |
| staging | `forge deploy -e staging` | `forge install --site <site> --product jira -e staging` |
| production | `forge deploy -e production` | `forge install --site <site> --product jira -e production` |

- Changing scopes triggers a *major version*. Deploy with
  `--approve MAJOR_VERSION_RULE`, then run `forge install --upgrade ...` on each site.
- Check installs with `forge install list`. Check logs with `npm run logs`
  (`forge logs -e development --since 15m`).

---

## Scripts

| Script | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run forge:lint` | Forge manifest & code checks |
| `npm run check` | All of the above. Run it before every PR. |
| `npm run tunnel` | `forge tunnel` |
| `npm run deploy` | Deploy to development |
| `npm run logs` | Last 15 min of development logs |

---

## Secrets & configuration

- **Never commit secrets.** `.env` and `.env.*` are git-ignored; only `.env.example` is committed.
- Forge apps **don't read `.env` at runtime**. Runtime settings are Forge variables, read in
  backend code with `process.env.<NAME>`. Each environment has its own values. Both of these
  are optional:
  ```bash
  # Which issues count as engineering work (a JQL filter, without ORDER BY)
  forge variables set -e development ENGINEERING_JQL 'project in (ENG, PAY)'
  # Pin a model instead of the newest active Sonnet (ids: Forge LLMs reference)
  forge variables set -e development LLM_MODEL <model-id>
  ```
  Add `--encrypt` for real secrets.
- AI runs on Forge LLMs, so no AI key is needed. Calls to any other external service must be
  declared in `manifest.yml` under `permissions.external.fetch.backend`.

---

## Roadmap / where to start

1. **Actions:** wire `linkIssue` / `addComment` to `jiraService` (`TODO(jira)`).
2. **Tune matching:** run the sample tickets, then adjust the prompt in `llmMatcher.ts` and the
   thresholds in `matchingService.ts` (keep `frontend/utils/format.ts` in step).
3. **Automation:** notify assignees, auto-link on high confidence (`TODO(automation)`).
4. **Settings:** an admin page module for the JQL, thresholds and link type.
5. **Caching:** store results per ticket in Forge storage to save tokens (needs `storage:app`).

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Forge CLI supports Node.js 22.x or 24.x` | Switch Node: `nvm use`, or put node@24 first on `PATH` |
| Panel not visible on the issue | Click the **Apps** button (or the TicketBridge icon) under the issue title; check `forge install list` |
| Lozenge says "Keyword match" | The AI call failed or timed out; the yellow notice and `npm run logs` give the reason. If it is a timeout, set `LLM_MODEL` to a faster (Haiku) model |
| No candidates found | Set `ENGINEERING_JQL`; searches run as the viewing user, so they need access to the engineering project |
| Panel spins / shows an error | Look at the tunnel terminal or `npm run logs`; make sure you deployed after manifest changes |
| `Not logged in` | `forge login` in a regular terminal (it needs interactive input) |
| Deploy says "approval requested" | Scope change → `forge deploy -e development --approve MAJOR_VERSION_RULE`, then `forge install --upgrade` |
