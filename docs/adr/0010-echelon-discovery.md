# 0010. Find Echelon bikes by control service or advertised name

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The EX-3 can advertise the sibling UUID 0bf669f0 or a name alone. Requiring the
0bf669f1 control service in the advertisement hides the bike in Chrome's picker.

## Decision

Adopt Ride One's ECH name prefix as an alternative to the Echelon service filter.
Request the control service as an optional service to grant access for name matches.
Quest has no FTMS driver, so keep the picker scoped to Echelon candidates.

## Consequences

The rider still explicitly chooses a device. A matching name alone cannot establish
a connection. Quest requires the Echelon service and characteristics before it can
exchange frames. No permission to scan in the background is needed.
