---
name: Bug report
about: Report something in Quest that does not work as the requirements say it should.
labels: bug
---

<!--
This issue is public. Remove personal details and secrets.
Do not report a security vulnerability here; follow SECURITY.md instead.
-->

## What happened?

<!-- Describe what you did, the result you expected and what happened instead. Name the requirement in docs/specs/L2.md if you know it. -->

## Steps to reproduce

<!-- Start with the screen. Include the smallest example that shows the problem, such as the route, the segment and the intensity level. -->

## Environment

<!--
Include the commit, the browser and version, the operating system and the device.
For a Bluetooth problem, give the bike model and whether it happened with the real bike or ?simulate.
For an accessibility barrier, describe the input method or assistive technology if helpful.
-->

## Logs or screenshots

<!-- Optional. -->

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
