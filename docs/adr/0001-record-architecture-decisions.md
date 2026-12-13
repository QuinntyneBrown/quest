# 0001. Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

Quest is built new on the tech stack, skills and rules of Telo Ride 1. AGENTS.md requires an ADR
for any departure from a platform's best practice and before changing the areas an ADR covers.
Telo Ride 1's ADRs record that project's history and do not bind this one.

## Decision

Decisions are recorded in `docs/adr/` as numbered Markdown files `NNNN-kebab-title.md` with the
sections Context, Decision and Consequences, and a status of Proposed, Accepted or Superseded by
NNNN. An accepted ADR is not edited for substance; a new ADR supersedes it.

## Consequences

- Reviewers check a change against the ADRs it touches.
- The detailed designs link the ADRs they rely on.
- A decision taken over from Telo Ride 1 is written here as Quest's own, with its reason.
