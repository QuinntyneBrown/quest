# 0008. Cache Quest for offline startup

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

L2-035 needs a complete copy after the first visit. This qualifies ADR 0005.

## Decision

The production worker prefetches local files in the background after bootstrap,
including the six scenery packs.

## Consequences

The trade-off is about 6.6 MB of uncompressed
files on first installation. No scene or player code is evaluated before its
screen needs it. Browser registration starts Angular's generated worker without
adding a client update service to the initial bundle. No prompt or forced reload
interrupts an active ride. The next visit can use the new version.
