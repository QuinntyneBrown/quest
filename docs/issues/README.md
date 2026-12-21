# Quest issues

From `frontend/`, run `npm run issues` and open [the viewer](http://127.0.0.1:4321).
Stop it with Ctrl+C. To browse from disk, open [index.html](../../tools/issues-viewer/index.html)
in Chrome or Edge and select the repository root.

## Create an issue

Copy [TEMPLATE.md](TEMPLATE.md) to `NNN-short-slug.md`. Start at `001`, leave no gaps
and never reuse a number. The viewer ignores this README and the template.
Use the same number in the first heading. For example,

```md
# 001 — Show target resistance

**Status:** Open · **Type:** Slice · **Journey:** J01 · **Effort:** 2 days
```

- Keep the field names and separate fields with `·`.
- Use `Open` or `Completed`. The viewer also counts `Done` and `Closed` as complete.
- Use `Slice` or `Epic`. Slice metrics exclude epics.
- Use a code from [journeys](../journeys.md) or `n/a`. Estimate effort in days.
- Follow the [definition of done](../definition-of-done.md). The viewer counts
  `- [ ]` and `- [x]` checklist items for each issue.
- Use relative links to Markdown files under `docs/` so they open in the viewer.

## Issues

- [001 — Deploy versioned Quest builds locally](001-local-release.md)
- [002 — Draw the Lakeside loop in both map mocks](002-lakeside-map.md)
- [003 — Synchronise the inset with the 3D rider](003-map-motion.md)
- [004 — Find Echelon bikes by advertised name](004-echelon-discovery.md)
- [005 — Open Quest over trusted home Wi-Fi](005-home-wifi.md)
- [006 — Fit the ride screen to a tablet, with fullscreen and disconnect](006-riding-on-tablet.md)
- [007 — Offer fullscreen throughout Quest](007-app-fullscreen.md)
