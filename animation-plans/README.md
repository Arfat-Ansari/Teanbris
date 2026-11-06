# Teanbris Studio animation plan

The repository has no first commit, so plans are stamped `NO-COMMIT (unborn worktree)` and must be reconciled against the current files before execution if the source changes.

| Order | Plan | Severity | Status | Dependency |
|---:|---|---|---|---|
| 1 | [001 — Stabilize the hero audit thread](001-stabilize-hero-audit-thread.md) | HIGH | DONE | None |
| 2 | [002 — Unify the marketing motion controller](002-unify-marketing-motion-controller.md) | HIGH | DONE | 001 |
| 3 | [003 — Replace broad UI transitions](003-replace-transition-all.md) | HIGH | DONE | Shared tokens from 001/002 |
| 4 | [004 — Remove competing ambient motion](004-remove-competing-ambient-motion.md) | MEDIUM | DONE | 002/003 |

Completed in order. The hero has one finite state owner, marketing motion is consolidated, broad transitions are gone, and only meaningful progress or loading loops remain.
