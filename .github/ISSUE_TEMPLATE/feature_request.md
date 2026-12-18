---
name: Feature request
about: Suggest something Quest should do for a rider, or an improvement to its documentation.
labels: enhancement
---

<!-- Use fictional examples. Keep personal details and secrets out of the issue. -->

## What problem would this solve?

<!-- Who is affected, and how does it serve Quest's mission (docs/specs/L0.md)? Describe a task that is difficult today. -->

## Proposed behaviour

<!-- Give an example of what you would like to happen and how to tell it works. Given-When-Then criteria are welcome. Name a related requirement in docs/specs if there is one. -->

## Alternatives and trade-offs

<!-- Optional. Mention workarounds or effects on the ride's smoothness, memory, accessibility or privacy. -->

## Definition of done

<!-- Every software change follows docs/definition-of-done.md in this order. Mark UI-only steps N/A, with a reason, when nothing visible changes. -->

- [ ] Requirements added or updated in `docs/specs` with the engineering-requirements skill
- [ ] `docs/journeys.md` and `docs/detailed-journeys.md` updated when work starts (journey, slices, requirements, completion %)
- [ ] UI: designs confirmed in Magic Patterns before anything else starts (link them)
- [ ] UI: HTML mocks in `docs/mocks` match the Magic Patterns designs (writing-html-mocks skill)
- [ ] UI: design system updated with new or changed components (extracting-design-systems skill)
- [ ] Detailed design added or updated in `docs/detailed-designs` (writing-software-design-documents skill)
- [ ] Implemented with the implementing-incrementally skill using ATDD: a failing Playwright acceptance test first, then the code
- [ ] `docs/lessons-learned.md` entry added and `docs/journeys.md` completion updated at the end; `node tools/verify/verify.mjs` and CI pass
