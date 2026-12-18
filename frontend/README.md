# Frontend

Run `npm ci`, then `npx playwright install chromium`. Start Quest with `npm start`.
Run `node tools/verify/verify.mjs` before pushing.

## Layout

```
frontend/
├── projects/api/          @quest/api: contracts, types, injection tokens
├── projects/domain/       @quest/domain: protocol/, bluetooth/, engine/, storage/
├── projects/components/   @quest/components: presentation components
├── projects/quest/        The app: pages, dialogs and the composition root
├── e2e/                   Playwright behaviour specs, fixtures and page objects
└── tools/verify/          Local verification
```
