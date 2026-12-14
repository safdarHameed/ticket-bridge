# Contributing to TicketBridge

Thanks for helping build TicketBridge! These guidelines keep the hackathon codebase easy to
work on together.

## Workflow

1. **Pull the latest `main`** and create a branch:
   `feature/<short-name>`, `fix/<short-name>` or `docs/<short-name>`.
2. Keep changes **small and focused**: one feature or fix per pull request.
3. Run **`npm run check`** (typecheck, ESLint, forge lint). It must pass.
4. Test in Jira with `forge tunnel` on your own site before opening a PR.
5. Open a **pull request** into `main` and describe:
   - what changed and why,
   - how you tested it (screenshot of the panel if the UI changed),
   - any manifest, scope or environment-variable changes.
6. Get at least **one review** before merging. Never force-push to `main`.

## Commit messages

Use short, imperative messages with an optional type prefix:

```
feat: show matched signals as tags
fix: handle tickets without a reporter
docs: explain forge register setup
```

## Code guidelines

- **TypeScript everywhere**, `strict` mode. Avoid `any`; add types to `src/shared/types.ts`.
- **New backend function?** Add its signature to `ResolverDefinitions` first, implement it
  in `src/backend/resolvers/index.ts`, and call it from the frontend with `invokeResolver`.
- **Resolvers stay thin.** Validate input, call a service, return. Logic goes in `services/`.
- **All Jira REST calls go through `jiraService.ts`.** Use `asUser()` unless there is a clear
  reason not to.
- **UI Kit only:** use components from `@forge/react`. No HTML elements and no third-party
  React component libraries; they won't render.
- **Reusable components:** sections are presentational and get data through props. State
  lives in `hooks/useTicketBridge.ts`.
- Mark unfinished work with `TODO(ai)`, `TODO(jira)` or `TODO(automation)` so it's easy to find.

## Manifest & permissions

- Discuss new **scopes** or **egress domains** with the team first. They force a major
  version and admins must re-approve the app.
- Don't commit a changed `app.id` (see README → *Work on your own copy*).
- After changing `manifest.yml`, run `forge lint` and redeploy.

## Secrets

- **Never commit secrets, API tokens or `.env` files.** Use `forge variables set --encrypt`
  for runtime secrets and update `.env.example` with a placeholder and a comment.
- If a secret is ever committed, tell the team right away and rotate it. Deleting the file
  isn't enough.

## Questions

Ask in the team channel, or open a draft PR early to get feedback.
