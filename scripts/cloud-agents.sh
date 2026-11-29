#!/usr/bin/env bash
# Cloud (Linux) stand-in for the Windows dispatch launchers: read-only Codex and Antigravity runs.
# Usage: scripts/cloud-agents.sh <codex|agy> <plan|research|review> "<prompt>" [base-ref]
#   review: asks the agent to review `git diff <base-ref>...HEAD` (default base: origin/HEAD's branch, else main).
# Read-only by design: codex runs with -s read-only, agy with --mode plan. No ccx gates; the user approves PRs.
# Logins are per container: `codex login --device-auth` and `agy` (Google OAuth) once per session.
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"

agent=${1:-}; role=${2:-}; prompt=${3:-}; base=${4:-}
case "$agent/$role" in
  codex/plan|codex/research|codex/review|agy/plan|agy/research|agy/review) ;;
  *) echo "usage: $0 <codex|agy> <plan|research|review> \"<prompt>\" [base-ref]" >&2; exit 2 ;;
esac
[ -n "$prompt" ] || { echo "prompt required" >&2; exit 2; }
command -v "$agent" >/dev/null || { echo "$agent not installed (npm install -g @openai/codex | https://antigravity.google/cli/install.sh)" >&2; exit 3; }

case "$role" in
  plan)     head="You are the PLANNER. Read-only: do not edit files. Return requirements, approach, write allowlist, Done When, verify commands and stop conditions." ;;
  research) head="You are the RESEARCHER. Read-only: do not edit files. Answer with facts from the repo, marking each FACT, INTERPRETATION or UNKNOWN." ;;
  review)
    [ -n "$base" ] || base=$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null || echo main)
    head="You are the REVIEWER. Read-only: do not edit files. Review the changes in \`git diff $base...HEAD\` (run it yourself) for bugs, weakened checks and scope creep. List findings by severity, or say none." ;;
esac
full="$head

$prompt"

if [ "$agent" = codex ]; then
  exec codex exec --skip-git-repo-check -s read-only "$full"
else
  exec agy -p "$full" --mode plan
fi
