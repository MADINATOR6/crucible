#!/usr/bin/env bash
# Session-start check for cloud (phone) sessions: tools installed, logins working, runner rejects bad arguments.
# Usage: bash cloud/check.sh        Exit 0 only if all nine lines are OK, else 1.
# Prints fixed labels and OK/FAIL only; command output is never echoed, so no tokens or codes can leak.
set -u
export PATH="${HOME:-/root}/.local/bin:/root/.local/bin:$PATH"
cd "$(dirname "$0")/.." || exit 1
runner=cloud/cloud-agents.sh
fails=0

report() { # label, status (0 = ok)
  if [ "$2" -eq 0 ]; then echo "OK    $1"; else echo "FAIL  $1"; fails=$((fails + 1)); fi
}
have() { command -v "$1" >/dev/null 2>&1; }

have codex; report "codex installed" $?
have agy; report "agy installed" $?

if have codex; then timeout -k 5 30 codex login status >/dev/null 2>&1 </dev/null; else false; fi
report "codex logged in" $?

agy_ok() {
  have agy || return 1
  local out
  out=$(timeout -k 5 60 agy -p "Reply with exactly: ok" --mode plan --sandbox 2>/dev/null </dev/null) || return 1
  [ "$(printf '%s' "$out" | tr -d '[:space:]')" = "ok" ]
}
agy_ok; report "agy answering" $?

# The runner must exit 2 on bad arguments (before any model call).
expect2() { # label, args...
  local label=$1 rc
  shift
  timeout -k 5 30 bash "$runner" "$@" >/dev/null 2>&1 </dev/null
  rc=$?
  bash -n "$runner" >/dev/null 2>&1 && [ "$rc" -eq 2 ]; report "runner exits 2: $label" $?
}
cli=""
have codex && cli=codex
[ -z "$cli" ] && have agy && cli=agy
missing=refs/heads/check-sh-no-such-ref
if git rev-parse --verify -q "$missing^{commit}" >/dev/null 2>&1; then cli=""; fi

expect2 "no arguments"
expect2 "unknown role" "${cli:-codex}" unknown probe
expect2 "missing prompt" "${cli:-codex}" plan
expect2 "more than 4 arguments" "${cli:-codex}" plan probe HEAD extra
if [ -n "$cli" ]; then
  expect2 "missing base ref" "$cli" review probe "$missing"
else
  report "runner exits 2: missing base ref" 1
fi

[ "$fails" -eq 0 ]
