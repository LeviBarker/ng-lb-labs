#!/usr/bin/env bash
set -euo pipefail

# Waits for the "Deploy to Firebase Hosting on PR" GitHub Actions check to finish
# and prints the preview base URL posted by github-actions on the PR.
#
# Usage:
#   wait-for-pr-preview.sh [PR_NUMBER_OR_URL]
#
# Environment variables:
#   TIMEOUT_SECONDS  Max time to wait for preview URL (default: 600)
#   POLL_INTERVAL    Seconds between polls (default: 10)

PR_TARGET="${1:-}"
TIMEOUT_SECONDS="${TIMEOUT_SECONDS:-600}"
POLL_INTERVAL="${POLL_INTERVAL:-10}"

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: gh CLI is required but not installed." >&2
  exit 1
fi

PR_ARGS=()
if [[ -n "$PR_TARGET" ]]; then
  PR_ARGS=("$PR_TARGET")
fi

PR_META="$(gh pr view "${PR_ARGS[@]}" --json number,headRefOid,url)"
PR_NUMBER="$(node -e "const d = JSON.parse(process.argv[1]); console.log(d.number);" "$PR_META")"
HEAD_SHA="$(node -e "const d = JSON.parse(process.argv[1]); console.log(d.headRefOid.slice(0, 7));" "$PR_META")"
PR_URL="$(node -e "const d = JSON.parse(process.argv[1]); console.log(d.url);" "$PR_META")"

echo "Waiting for Firebase Hosting preview on PR #${PR_NUMBER} (commit ${HEAD_SHA}): ${PR_URL}" >&2

extract_preview_url() {
  local comments_json
  comments_json="$(gh pr view "$PR_NUMBER" --json comments)"
  node -e '
    const data = JSON.parse(process.argv[1]);
    const headShort = process.argv[2];
    const botComments = (data.comments || []).filter(
      (c) => c.author && c.author.login === "github-actions" && /https:\/\/[^\s\])"]+\.(?:web\.app|firebaseapp\.com)/.test(c.body || "")
    );
    const matching = botComments.filter((c) => (c.body || "").includes(`commit ${headShort}`));
    const chosen = matching.length > 0 ? matching[matching.length - 1] : null;
    if (!chosen) process.exit(1);
    const match = chosen.body.match(/https:\/\/[a-zA-Z0-9.-]+\.(?:web\.app|firebaseapp\.com)/);
    if (!match) process.exit(1);
    console.log(match[0]);
  ' "$comments_json" "$HEAD_SHA"
}

check_workflow_failed() {
  local checks_json
  checks_json="$(gh pr checks "$PR_NUMBER" --json name,state,conclusion 2>/dev/null || echo '[]')"
  node -e '
    const checks = JSON.parse(process.argv[1] || "[]");
    const failed = checks.filter((c) => {
      const state = String(c.state || "").toUpperCase();
      const conclusion = String(c.conclusion || "").toUpperCase();
      return ["FAILURE", "FAILED", "CANCELLED", "TIMED_OUT", "ERROR"].includes(conclusion)
        || ["FAILURE", "FAILED", "ERROR"].includes(state);
    });
    if (failed.length > 0) {
      for (const f of failed) {
        console.error(`Check failed: ${f.name} (state=${f.state}, conclusion=${f.conclusion})`);
      }
      process.exit(0);
    }
    process.exit(1);
  ' "$checks_json"
}

START_TS="$(date +%s)"
while true; do
  if URL="$(extract_preview_url 2>/dev/null)"; then
    printf '%s\n' "$URL"
    exit 0
  fi

  if check_workflow_failed; then
    echo "GitHub Actions failed before posting a preview URL. Inspect with: gh pr checks ${PR_NUMBER}" >&2
    exit 2
  fi

  NOW_TS="$(date +%s)"
  ELAPSED=$((NOW_TS - START_TS))
  if (( ELAPSED >= TIMEOUT_SECONDS )); then
    echo "Timed out after ${TIMEOUT_SECONDS}s waiting for Firebase Hosting preview comment on PR #${PR_NUMBER} (commit ${HEAD_SHA})." >&2
    exit 3
  fi

  sleep "$POLL_INTERVAL"
done
