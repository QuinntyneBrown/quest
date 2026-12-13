# Tools

Scripts run from the repository, outside the app's build. None exists yet; each is added by the
first change that needs it. Telo Ride 1's tools are the reference:

| Tool | Does |
|---|---|
| `verify/verify.mjs` | Runs every CI check and the unit tests locally; run it before pushing |
| `bluetooth/` | Scans a real bike, by hand, to check what it advertises |
| `video-record/`, `video-audio/`, `video-build/` | Record, narrate and build the film of a slice |
| `icons/` | Renders the app's icons from the logo |
| `blender/` | Builds 3D courses in Blender, if Quest has any |
