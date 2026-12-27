---
trigger: always_on
---

# Always Ship Code Changes as a PR with Preview

Whenever you make code changes in this repository (unless the user explicitly says not to open a PR):

- Follow the `ship-pr-preview` skill end-to-end: create a feature branch off `main`, add/run relevant tests and build verification, commit, push, open a GitHub pull request, and wait for GitHub Actions to post the Firebase Hosting preview base URL.
- For pure questions, explanations, or read-only lookups with no code changes, do not create a branch or PR.
