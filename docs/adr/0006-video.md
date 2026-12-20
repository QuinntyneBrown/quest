# 0006. Isolate YouTube embeds in @quest/video

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

Quest needs ordered playlist IDs without a server or a key stored on the device.

## Decision

Use YouTube’s privacy-enhanced videoseries embed with autoplay off. Read the
playlist reported by the player, validate each ID and release the frame.

## Consequences

This depends on YouTube’s message format and only works for lists exposed by
the embed. Fail closed on a timeout or an invalid response. Use the same
origin and source checks during rides. No remote script runs in the app.

The app loads @quest/video dynamically for import or playback. It depends
only on api within Quest. The domain editor receives a lookup callback and
owns the single atomic write. Like the scene in ADR 0005 the ride loads
the component dynamically to keep the initial bundle small.
