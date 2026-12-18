# Definition of done

This applies to every issue that changes software: features, bug fixes, refactors and
infrastructure. An issue is done only when every step that applies is complete, in this order.
Steps 3 to 5 apply to changes people can see. Skip them only for changes with no visible effect,
and say why in the issue.

## 1. Specify before solving

Use the [engineering-requirements](../.claude/skills/engineering-requirements/SKILL.md) skill to
add or update the L1 and L2 requirements in [docs/specs](specs/README.md) before any design or
code. Each requirement traces to the mission ([L0](specs/L0.md)), and each L2 requirement has
Given-When-Then acceptance criteria.

## 2. Update the journeys

Update [journeys.md](journeys.md) and [detailed-journeys.md](detailed-journeys.md) when work
starts. Add or change the journey and its slices, list their requirements, and recalculate the
days and the completion percentage. Update them again when the work is finished.

## 3. Confirm the design in Magic Patterns (UI changes)

Nothing starts until every affected screen, dialog and state has a design in Magic Patterns. If a
design is missing, create it in Magic Patterns first and link it in the issue.

## 4. Write HTML mocks that match the design (UI changes)

Use the [writing-html-mocks](../.claude/skills/writing-html-mocks/SKILL.md) skill to add or update
the mocks in [docs/mocks](mocks/README.md) for every state, in both themes, for every form factor
in [AGENTS.md](../AGENTS.md): the 11" tablet in landscape, desktop, and phone and tablet in
portrait. The mocks must match the Magic Patterns design, and `docs/mocks/manifest.json` lists
them. Record any intentional difference in the issue.

## 5. Update the design system (UI changes)

Use the [extracting-design-systems](../.claude/skills/extracting-design-systems/SKILL.md) skill to
extract any new or changed component, button, token or pattern into
[docs/design-system](design-system/README.md).

## 6. Write the detailed design

Use the
[writing-software-design-documents](../.claude/skills/writing-software-design-documents/SKILL.md)
skill to add or update the feature's design in [docs/detailed-designs](detailed-designs/README.md),
with its diagrams, before implementation. A decision that departs from best practice, or that
Quest takes over from Telo Ride 1, gets an ADR in [docs/adr](adr/README.md).

## 7. Implement incrementally with ATDD

Before a slice, read [lessons-learned.md](lessons-learned.md) and apply the lessons that fit. Then
use the [implementing-incrementally](../.claude/skills/implementing-incrementally/SKILL.md) skill,
with acceptance test-driven development, in thin slices. Each slice follows these steps:

1. Write an acceptance test that fails, taken from an L2 acceptance criterion: a Playwright test
   in `frontend/e2e` with page objects, against the simulated bike and the fake
   `navigator.bluetooth`. Rules with many cases (the protocol, the workout engine, the personal
   best) also get unit tests on a fake clock.
2. Watch it fail for the expected reason.
3. Write the least code that makes it pass, then refactor.
4. Run `node tools/verify/verify.mjs` before opening the pull request.

Mocks, designs, the design system, docs and test-only changes get no tests (see
[AGENTS.md](../AGENTS.md)).

## 8. Close the loop

- Add the slice's entry to [lessons-learned.md](lessons-learned.md): what slowed it, new lessons,
  and how each earlier lesson it applied worked.
- Bring [journeys.md](journeys.md) and [detailed-journeys.md](detailed-journeys.md) to their final
  days and percentage.
- Make the pull request link the issue and tick its definition of done checklist.
