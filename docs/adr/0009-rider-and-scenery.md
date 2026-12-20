# 0009. Bring Ibiza's rider and lighting lessons to Quest

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The [riding screen](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=nTpEemryVJMtAYYe5fTEje) shows an anatomical road rider, a textured path and shadow under trees.
The capsule model and solid sky miss that target.

## Decision

Use the connected, skinned body from Ride One's rider.glb with its baked turn.
Sample the seated clip from distance and fit the shoes and bike to its contact points.
The eight Quest looks provide colour and proportions. Keep the simpler figure for a missing asset.
Use the existing WebGPU renderer, shared geometry, a single detail texture, distance
attenuation, baked lighting and inexpensive contact shadows. Keep all scenery local.

## Consequences

The cache gains a rider model. No second animation loop or external runtime is needed.
The ride owns the mixer, skeleton, geometry, materials and textures. Ibiza's
race grid, advertising, event choreography and opponent logic do not belong to a
solo interval route. The light and roadside details follow each place and time of day.