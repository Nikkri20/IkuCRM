# Frontend Testing

Minimal frontend safety net:

- `npm run lint` - lint the JS runtime layer
- `npm run typecheck` - typecheck the TS API/contracts layer
- `npm run test:smoke` - run one Playwright smoke flow
- `npm run test:e2e` - run the whole e2e suite
- `npm test` - lint + typecheck + smoke
- `npm run build` - verify the Vite production build still works

CI:

- GitHub Actions workflow: `.github/workflows/frontend-ci.yml`
- runs on `push` and `pull_request` when files under `frontend/` change
- installs Node.js 20, project dependencies, Chromium for Playwright
- validates the typed API/tooling layer via `npm run typecheck`
- builds the frontend with Vite before smoke
- executes `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run test:smoke`
- uploads `playwright-report/` and `test-results/` as artifacts
- uses the bundled npm Alpine runtime, so smoke does not depend on jsDelivr
- installs dependencies with `npm ci`

Current smoke path covers:

1. login flow on `public/index.html`
2. transition into `clients.html`
3. sidebar navigation to `lawyers`
4. opening a lawyer card
5. opening a client profile from a lawyer card
6. returning back to `lawyers`

First run:

1. install Node.js and npm
2. run `npm ci`
3. run `npx playwright install`

Optional local shortcut:

- if Chromium download is blocked, you can run smoke against an installed branded browser
- set `PLAYWRIGHT_BROWSER_CHANNEL=msedge` or `PLAYWRIGHT_BROWSER_CHANNEL=chrome`

Current limitation:

- the first local Playwright run still needs `npx playwright install`
