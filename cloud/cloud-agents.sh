#!/usr/bin/env bash
# Cloud (Linux) stand-in for the Windows dispatch launchers: read-only Codex and Antigravity runs.
# Usage: cloud/cloud-agents.sh <codex|agy> <plan|research|review> "<prompt>" [base-ref]
#   review: asks the agent to review `git diff <base-ref>...HEAD` (default base: origin/HEAD's branch, else main).
# Read-only intent: codex runs with -s read-only; agy with --mode plan --sandbox (terminal restrictions on). agy's
# plan mode alone is not a write guard (a review of this script found that), so treat agy output as advisory.
# Cloud-only exception to ccx: no ccx gates here; the user approves the PR.
# Logins are per container: `codex login --device-auth` and `agy` (Google OAuth) once per session.
# Codex uses the PC's two models (ccx/policy.json), picked here by role, not by ccx class: Astra 6.3 (high) plans and
# reviews, Sol 6.2 (medium) researches. CODEX_MODEL=<name> changes the model, not the effort. Antigravity plans and
# reviews with Gemini Neon (high) and researches with Gemini Helium (medium); AGY_MODEL=<name> changes it. A container
# whose agy does not list the name yet runs agy's own default and says so.
# Every run stops after 30 minutes (exit 124; 137 if it ignores the stop and is killed 30 s later): no agent runs
# without a time limit (AGENTS.md, Unattended Sessions). The PC launchers' 20-minute silence guard is not copied here.
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"

[ $# -le 4 ] || { echo "too many arguments: quote the prompt" >&2; exit 2; }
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
    git rev-parse --verify -q "$base^{commit}" >/dev/null || { echo "base ref not found: $base" >&2; exit 2; }
    head="You are the REVIEWER. Read-only: do not edit files. Review the changes in \`git diff $base...HEAD\` (run it yourself if you can) for bugs, weakened checks and scope creep. List findings by severity, or say none." ;;
esac
full="$head

$prompt"
# Headless agy cannot run commands without a permission rule, so give it the diff inline (capped at 60 KB).
if [ "$agent/$role" = agy/review ]; then
  full="$full

Do not run any commands or tools; the whole diff is below.
--- git diff $base...HEAD ---
$(git diff "$base...HEAD" | head -c 60000)"
fi

if [ "$agent" = codex ]; then
  case "$role" in research) model=gpt-6.2-sol effort=medium ;; *) model=gpt-6.3-astra effort=high ;; esac
  model=${CODEX_MODEL:-$model}
  echo "codex: $model, effort $effort" >&2
  # The repo's .codex/config.toml raises this limit on the PC, but Codex ignores it until the folder is trusted
  # (never in a fresh container). AGENTS.md now fits the 32 KiB default; the same value here is spare room.
  # stdin closed: codex exec also reads a piped stdin, so an open pipe would keep it waiting.
  exec timeout -k 30 1800 codex exec --skip-git-repo-check -s read-only -m "$model" -c model_reasoning_effort="$effort" \
    -c project_doc_max_bytes=65536 "$full" </dev/null
else
  case "$role" in research) model=gemini-helium-medium ;; *) model=gemini-4-neon-high ;; esac
  model=${AGY_MODEL:-$model}
  if timeout 60 agy models </dev/null 2>/dev/null | cut -f1 | grep -qxF -- "$model"; then set -- --model "$model"; else echo "agy does not list $model: running its default" >&2; set --; fi
  echo "agy: ${2:-default model}" >&2
  exec timeout -k 30 1800 agy -p "$full" --mode plan --sandbox "$@" </dev/null
fi
