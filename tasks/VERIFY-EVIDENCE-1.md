# VERIFY-EVIDENCE-1: a suite that did not report its results cannot pass verify

User request, 22 Dec 2026: "yes fix the ccx false-pass bug".

## Problem

On 22 December an antivirus stopped three suites as they started. PowerShell still ended with exit 0, so `ccx verify` recorded PASS for suites that ran no test (4-byte logs). Other logs stop after one or two cases, so "the log is not empty" is not proof either.

## Change

A command stage may carry `expect`, a pattern for the results line. Exit 0 without that line is a FAIL. The check sits in the one function that serial verify, parallel verify and `health -Full` share.

## Write allowlist

`scripts/ccx-ops.ps1`, `scripts/test-ccx-ops.ps1`, `ccx/policy.json`, `ccx/ARCHITECTURE.md`, `tasks/VERIFY-EVIDENCE-1.md`

## Done when

- [ ] A silent, a cut-off and a "0/0" suite fail verify, serial and parallel; a suite that reports passes; a failing exit code still fails.
- [ ] Every command stage in `ccx/policy.json` has a pattern that matches its suite's real results line.
- [ ] Full `ccx verify -TaskId VERIFY-EVIDENCE-1` passes and Codex reviews the change.

## Stop

No antivirus setting changes without the user's yes. No push.
