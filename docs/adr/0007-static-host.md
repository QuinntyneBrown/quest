# 0007. Serve Quest on Azure Static Web Apps

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

Quest needs HTTPS for Bluetooth and a fallback for browser routes.

## Decision

Publish only
the Angular browser output. No API, identity provider for riders or remote ride
store is required. Keep mutable files revalidated and cache content-hashed
scripts and styles for one year. Exclude file extensions and scenery from the
fallback. Route data and rider-facing addresses both live under /routes.

Use the main branch job identity to read a deployment token for this one site
at publish time.

## Consequences

Provisioning and hardware verification are human release steps.

## Local target

Issue 001 adds a Windows loopback target for the same browser output. Serve the same route and header rules over HTTPS with a dedicated certificate and a limited scheduled task. Local Git completion hooks publish here independently of the optional Azure job. The host serves only static assets and holds no rider data.
