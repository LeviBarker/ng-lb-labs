---
name: ship-pr-preview
description: >-
  Default end-to-end workflow for code changes in this repository: implements a
  requested code change on a feature branch, adds and runs unit and/or BDD E2E
  tests, verifies the production build, opens a GitHub pull request, waits for
  GitHub Actions (Deploy to Firebase Hosting on PR) to post the preview comment,
  and returns the Firebase Hosting preview base URL. Use for any code change in
  this repo unless the user explicitly asks not to open a PR, or when asked to
  run the implement-test-PR-preview workflow.
---

# Ship PR with Preview URL

Execute the following steps in order to deliver a requested change in `ng-lb-labs` with automated verification and a live Firebase Hosting preview base URL.

## 1. Create a Branch

Ensure you are on a dedicated branch off `main` (do not commit directly to `main`):

```bash
git checkout -b feat/<short-kebab-description>
```

Use an appropriate prefix (`feat/`, `fix/`, `chore/`, `refactor/`, `test/`).

## 2. Implement the Requested Change

Make the smallest, cleanest change that satisfies the user's request while following repository conventions (Angular 19, existing directory layout under `src/app/`, `package.json` scripts).

## 3. Add Tests

Add tests proportional to the change:

- **Unit tests**: Add or update colocated `*.spec.ts` files (Jasmine/Karma) for logic, services, pipes, guards, or component behavior.
- **BDD E2E tests**: For user-facing UI or route changes, add or update scenarios under `tests/features/*.feature` and step definitions under `tests/steps/*.js` (Cucumber + Playwright). Note that CI runs `npm run test:cucumber` against `http://localhost:4200`.

## 4. Test Yourself Locally

Verify the change before pushing:

1. **Production build** (catches TypeScript, template, and bundle-budget errors):
   ```bash
   npm run build
   ```
2. **Unit tests** (when `.spec.ts` files were added or affected):
   ```bash
   npx ng test --watch=false --browsers=ChromeHeadless
   ```
3. **BDD E2E tests** (when UI or `tests/` were changed, matching `.github/workflows/firebase-hosting-pull-request.yml`):
   - Start the dev server in the background (`CI=true npm start`) and wait for `http://localhost:4200` (e.g., `npx wait-on http://localhost:4200`).
   - Run `npm run test:cucumber`.
   - Stop the background dev server afterward so no stray process remains.

Fix any failures and re-run before proceeding.

## 5. Commit, Push, and Open a GitHub PR

1. Inspect `git status` and `git diff` to confirm only intended files are changed.
2. Stage and commit with a concise conventional commit message (`feat(...)`, `fix(...)`, etc.).
3. Push the branch and create a pull request:
   ```bash
   git push -u origin HEAD
   gh pr create --fill
   ```
   Include a clear summary and the verification commands you ran in the PR body (use `--title` and `--body` if `--fill` is not sufficient).

## 6. Wait for GitHub Actions and Retrieve the Preview Base URL

The repository workflow [firebase-hosting-pull-request.yml](../../../.github/workflows/firebase-hosting-pull-request.yml) runs `build`, `test:cucumber`, and `FirebaseExtended/action-hosting-deploy@v0`, which posts a `github-actions` comment on the PR containing the Firebase Hosting preview URL for project `lb-labs`.

Run the helper script to wait for CI to finish and print the preview base URL:

```bash
.agents/skills/ship-pr-preview/scripts/wait-for-pr-preview.sh
```

You can also pass an explicit PR number or URL:

```bash
.agents/skills/ship-pr-preview/scripts/wait-for-pr-preview.sh <pr-number>
```

If CI fails, inspect the logs with `gh pr checks` / `gh run view --log-failed`, fix the issue on the same branch, push, and re-run the helper script.

## 7. Report Back

Return a concise response containing:

- A summary of the code change and tests added
- Local verification results (`npm run build`, unit/E2E tests)
- The GitHub PR URL
- The **Firebase Hosting preview base URL** (e.g. `https://lb-labs--prXX-....web.app`) posted by GitHub Actions
