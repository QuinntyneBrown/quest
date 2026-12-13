# Frontend

The Angular workspace: the product. It is not scaffolded yet; the first slice does it with the
`angular-new-app` skill, following `AGENTS.md` (*Frontend*).

Planned layout, as in Telo Ride 1:

```
frontend/
├── projects/api/          @quest/api: contracts, types, injection tokens
├── projects/domain/       @quest/domain: protocol/, bluetooth/, engine/, storage/
├── projects/components/   @quest/components: presentation components
├── projects/quest/        The app: pages, dialogs and the composition root
├── e2e/                   Playwright behaviour specs, fixtures and page objects
└── scripts/               Build helpers (bundle size, serving dist)
```

`.editorconfig` and `.prettierrc` are Telo Ride 1's and are already here. Adding
`package-lock.json` turns the CI jobs on (`.github/workflows/ci.yml`).
