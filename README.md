# Angular Portfolio with Module Federation

This personal portfolio is built from two Angular applications:

- **Host** (`mf-first-project`): the homepage, navigation, and personal content.
- **Remote** (`remote`): the project gallery, loaded by the host at runtime with Webpack Module Federation.

## Project scope

### FE — in scope

- A responsive portfolio with an introduction, skills, contact details, and projects.
- Separate Angular host and remote applications, with lazy loading through Webpack Module Federation.
- Static portfolio data generated from Contentful and LinkedIn status data.
- Hash-based navigation that works on GitHub Pages without server-side rewrite rules.

### BE — out of scope

The deployed site does not include an application backend, database, authentication, or runtime API calls. Dynamic source data is fetched by a GitHub Actions workflow and published as a static JSON file alongside the frontend. The contact action is an email link.

GitHub Pages serves static files and cannot run backend code. The browser reads the generated JSON; it never receives the Contentful or Apify credentials.

### OPS — in scope

- A GitHub Actions workflow to install dependencies, build both applications, and publish them to GitHub Pages.
- The host and remote are published to one static site: the host at the root and the remote under `/remote/`.
- The remote URL is configured using the repository owner and name.

Cloud provisioning, backend infrastructure, logging, and server-side monitoring are not included. The host and remote are separate at runtime, but this project releases them together through one workflow; they do not have independent deployments.

## Language and localization

Developer-facing documentation and code comments must be written in English. User-facing portfolio content may use other languages and can be translated. The sample portfolio copy is currently in Italian, but this project does not yet include a translation framework or translation catalogs.

## Run locally

```bash
npm ci
npm run start:mf
```

Open <http://localhost:4200>. The host runs on port `4200`; the remote runs on port `4201` and serves `remoteEntry.js`.

Home is at `/#/`. Use the **Progetti** link to open the project gallery at `/#/projects`, the only page that loads the remote; unknown routes redirect to Home. Routes use the URL fragment, so they also work on static hosting such as GitHub Pages without rewrite rules.

## Linting

Run the repository lint checks with:

```bash
npm run lint
```

This runs Prettier formatting checks, then ESLint, then a check that the remote's templates and TypeScript contain no bracketed Tailwind values (see [Styling and design tokens](#styling-and-design-tokens)). ESLint enforces Angular rules and application-layer dependency boundaries; the same command runs in the pull-request checks workflow.

## End-to-end and visual tests

Run the host and remote together through Playwright:

```bash
npm run test:e2e
```

Playwright starts both development servers, uses deterministic site-data fixture content, and checks the Home and `/projects` routes, the unknown-route redirect, About anchor navigation from both routes, direct hash URLs, Back/Forward, orbit hover/focus interactions, mobile overflow, the remote-load error page and its reload recovery, and the remote running standalone. The visual test compares Home, `/projects` and the standalone remote against committed desktop and mobile screenshots; it fails if any expected baseline is missing.

Generate or update screenshot candidates only through the manual **Generate visual baselines** GitHub Actions workflow. The manual workflow and regular PR e2e job use the same pinned Playwright container (`mcr.microsoft.com/playwright:v1.66.1-noble`), browser version, viewport sizes, fixture data, and reduced-motion setting. Download the `visual-baseline-candidates-*` artifact, review the images, and copy accepted files into `e2e/portfolio.spec.ts-snapshots/` using Playwright's expected snapshot names (`home-desktop-chromium-linux.png`, `home-mobile-chromium-linux.png`, `projects-desktop-chromium-linux.png`, `projects-mobile-chromium-linux.png`, `remote-standalone-desktop-chromium-linux.png` and `remote-standalone-mobile-chromium-linux.png`). Commit accepted baselines with the related change; never update committed baselines automatically from a workflow or developer workstation. Manual candidate generation remains independent of committed snapshots, so it continues to work before baselines exist.

The PR e2e job compares screenshots against committed baselines and fails on unexpected differences. On failure it uploads Playwright's actual, expected, and diff images together with the HTML report as `playwright-failure-artifacts-*`.

## Architecture and data flow

The site has three runtime/build pieces:

1. **Angular host** (`mf-first-project`) owns the layout (header and footer), the Home and Projects pages, and the site-data feature. See [Host structure and routes](#host-structure-and-routes).
2. **Angular remote** (`remote`) exposes the projects gallery through Webpack Module Federation. The host loads it lazily on the `/projects` route.
3. **Generated site data** (`public/site-data.json`) contains the LinkedIn availability flag and normalized Contentful blog posts. Angular copies this file to the host's public root during the build.

Data is fetched and published before the static site deployment:

```text
Apify ───────────────┐
                     ├─> scripts/fetch-data.js ─> public/site-data.json
Contentful Delivery ─┘                                  │
                                                        ├─> Angular host
                                                        └─> GitHub Pages
```

In the browser, `SiteDataService` requests `./site-data.json`, validates its shape, and exposes loading, loaded, and error states. The Contentful component renders the blog posts and resolves linked entries/assets from the JSON `includes` collections. The open-to-work badge reads its boolean from the same service. No Contentful or Apify request is made by the deployed browser application.

The reusable GitHub Pages workflow builds the remote and host into one Pages artifact. The host is published at the site root and the remote under `/remote/`; the build derives the base path and remote URL from the repository name.

## Host structure and routes

```text
src/app/
  app.ts, app.html     root component: sets the document title and renders the shell
  app.routes.ts        route table
  app.config.ts        router (hash location, anchor scrolling), HTTP, zoneless change detection
  core/config/         profile constants (owner name, contact email and link, career start year) and the experience-years helper
  layout/              app-shell (header, route outlet, footer), site-header, site-footer
  shared/ui/atoms/     button, section-kicker
  features/site-data/  data-access (service, types, validation) and its UI
                       (contentful-content, open-to-work-badge)
  pages/home/          Home and its sections: hero, orbit-illustration, about, projects-link
  pages/projects/      the Projects page and its remote-unavailable error state
```

`app.ts` and `app.routes.ts` are the only files that compose these layers. ESLint (`eslint.config.mjs`) enforces the dependency directions: `core` and `shared` import only from themselves, features import only `core`, `shared` and their own folder, `layout` imports `core`, `shared` and `layout`, and pages import `core`, `shared` and features. So a page cannot import another page or `layout`, and a feature cannot import another feature. The remote under `projects/remote/` is a separate application outside these rules.

| URL             | Renders                                                                                                                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/#/`           | Home: the hero (with the open-to-work badge and the orbit illustration), About (`id="about"`, with the Contentful posts) and a projects section with a link to `/projects`. It never loads the remote gallery. |
| `/#/projects`   | The Projects page: a host `Progetti` heading and federation note, with the remote gallery lazily loaded between them. If the remote fails to load, an error message with **Riprova** replaces it.              |
| any other route | Redirects to Home.                                                                                                                                                                                             |

The header and footer come from `layout/app-shell/` and appear on every route. The header's **Chi sono** link is a route link to `/` with the `about` fragment (`/#/#about`). Anchor scrolling is enabled, so the link works from `/projects` (it opens Home, then scrolls to About) and scrolls back to About when clicked again on `/#/#about`. Scroll position restoration is also enabled, so Back and Forward return to the previous route and scroll position.

## Fetching and updating data

[`scripts/fetch-data.js`](./scripts/fetch-data.js) fetches source data and writes the generated JSON:

- **Contentful:** makes authenticated `GET` requests to the Content Delivery API (`cdn.contentful.com`) using `CONTENTFUL_SPACE_ID` and `CONTENTFUL_ACCESS_TOKEN`. The entries request sets `content_type=pageBlogPost`, `include=10`, and `limit=1000`; `skip` pagination is used if more than one page is needed. The API filter limits primary results to the `pageBlogPost` content type. The script applies the same content-type check as a safeguard. Linked entries and assets in the API response's `includes` are normalized and retained so the frontend can resolve references.
- **Locale and asset normalization:** Contentful locale maps are reduced to `en-US` when available, otherwise the first available locale is used. Entries are stored with their ID, content type ID, and normalized fields. Assets include their ID, title, description, URL, and MIME type.
- **LinkedIn availability:** calls the Apify actor endpoint with `APIFY_TOKEN` and `LINKEDIN_PROFILE_URL`, then reads its boolean `openToWork` result. If the Apify request fails, credentials are missing, or the result is invalid, the script logs a warning and uses `true` as the fallback; Contentful fetching continues.
- **Output:** writes `openToWork`, the filtered Contentful items and included references, and `lastUpdated` to `public/site-data.json`. It compares the meaningful data with the existing file and avoids rewriting it when unchanged. Changed files are written atomically.

### Run the fetcher locally

Node.js 22 or later is required. The fetcher does not load `.env` files itself; provide the variables in the process environment. For example, keep credentials in a local ignored file such as `.env.local` and source it in the shell:

```bash
set -a
. ./.env.local
set +a
node scripts/fetch-data.js
```

The local environment needs:

| Variable                  | Required for            | Notes                                                               |
| ------------------------- | ----------------------- | ------------------------------------------------------------------- |
| `CONTENTFUL_SPACE_ID`     | Contentful fetch        | Contentful space ID                                                 |
| `CONTENTFUL_ACCESS_TOKEN` | Contentful fetch        | Content Delivery API access token                                   |
| `APIFY_TOKEN`             | Apify fetch             | Not needed when using the local override                            |
| `LINKEDIN_PROFILE_URL`    | Apify fetch             | LinkedIn profile URL passed to the Apify actor                      |
| `OPEN_TO_WORK_OVERRIDE`   | Optional local override | Set to `true` or `false` to skip Apify; Contentful is still fetched |

The `.env` and `.env.*` patterns are ignored by Git (except `.env.example`). Never commit credentials or put them in the generated public JSON. The generated `public/site-data.json` is public site data, not a secrets file.

Run the fetcher tests without contacting either external service:

```bash
node --test scripts/fetch-data.test.js
```

### Automated schedule and deployment

The [`update-and-deploy.yml`](./.github/workflows/update-and-deploy.yml) workflow runs on a weekly schedule and can also be started manually from the GitHub Actions tab. GitHub Actions cron is UTC-based, so the workflow has two Sunday UTC triggers and checks `Europe/Rome` before proceeding; only the run corresponding to Monday at 00:xx local time continues. The intended run time is Monday at 00:01 in Italy, including daylight-saving changes.

On a scheduled or manual run, the workflow:

1. Runs the fetcher tests.
2. Runs the data fetcher with credentials supplied from GitHub Actions secrets (`APIFY_TOKEN`, `LINKEDIN_PROFILE_URL`, `CONTENTFUL_SPACE_ID`, and `CONTENTFUL_ACCESS_TOKEN`).
3. Commits and pushes only `public/site-data.json` when it changed.
4. Calls the Pages deployment workflow with the resulting commit. If the data is unchanged, it deploys the current checked-out commit.

Configure these values as repository or environment secrets in GitHub; do not define them in tracked files. The standard Pages workflow also deploys on pushes to `main` or `master`.

Pull requests targeting `main` or `master` run formatting checks, Angular tests, data-fetcher tests (using mocked HTTP responses), tests of the host's remote URL configuration, production builds for both applications, and checks that the Pages artifact contains the host and remote entry points. These pull-request checks do not call Apify or Contentful.

## How Module Federation works here

1. `projects/remote/webpack.config.js` exposes the `App` component as `./Component`. This is the remote's only supported API: `App` is the remote's standalone Angular component, with no inputs or outputs, and `src/remotes.d.ts` types it for the host. The host must not import anything else from the remote.
2. The host's `webpack.config.js` declares the remote as an ESM module that is loaded with a dynamic `import()`, so the host still starts when the remote is unreachable. Development builds use `http://localhost:4201/remoteEntry.js`. Production builds take the URL from `MF_REMOTE_URL` (see [Build locally](#build-locally)); the GitHub Pages workflows supply it.
3. `src/app/app.routes.ts` loads the exposed component when `/projects` is requested. If the remote entry or its chunks fail to load, for example because of a network error, a 404 or a shared-version mismatch, `/projects` shows an error message with a **Riprova** button that reloads the page, and the error is logged to the console. Home does not depend on the remote.
4. Angular dependencies are shared as singletons between host and remote, with strict version checks.

Change a project card in `projects/remote/src/app/app.html`: that content comes from the remote application, not the host template.

## Styling and design tokens

Both applications are styled with [Tailwind CSS v4](https://tailwindcss.com) utilities on top of one shared token theme.

- `theme/tokens.css` is the design-token contract between host and remote. Raw values (`--palette-*`) sit underneath semantic tokens (`--color-surface`, `--color-text`, `--color-accent`, font, type-size and radius tokens) that components use as utilities, for example `bg-surface` or `text-text-muted`. Both apps import the file at build time, and every token is emitted as a CSS custom property. Tokens are additive: never rename or remove one that a deployed remote may use.
- `theme/base.css` holds the page reset and base styles. Only page owners import it: the host's `src/styles.css`, and the remote's `projects/remote/src/styles.css` when the remote runs standalone.
- The host generates its utilities globally in `src/styles.css`. The remote generates its own inside its exposed component's stylesheet, `projects/remote/src/app/app.css`, because the remote's global stylesheet is not loaded when the host embeds it. Angular scopes those utilities to the remote, and the remote reads the token values from the host page, so a future theme (for example dark mode) applies to both.
- In remote templates, use named tokens instead of bracketed arbitrary values such as `text-[0.5rem]`. Angular's emulated encapsulation corrupts selectors with escaped brackets, and the rule silently stops matching. Add the value to the `@theme inline` block in `projects/remote/src/app/app.css`; `npm run lint` rejects brackets in the remote's templates and TypeScript, and the pull-request checks also scan the remote's production build for the selectors Angular mangles, which catches brackets the source check cannot see, such as those from `@apply`.
- The remote's `anyComponentStyle` budget (12 kB warning, 16 kB error) holds its whole utility layer, which is about 11.6 kB. If a change crosses the warning, don't raise the budget again: generate the remote's utilities once in a shared stylesheet instead of in the component.
- The orbit illustration keeps plain CSS in its component stylesheet, `src/app/pages/home/sections/orbit-illustration/orbit-illustration.css`, because its geometry is driven by custom properties and keyframes.

## Customize the portfolio

- Edit the introduction, skills, and contact details in the home page sections under `src/app/pages/home/sections/`, and the header and footer under `src/app/layout/`.
- Edit layout and styling with Tailwind utilities in the templates; change colours, fonts, and type sizes in `theme/tokens.css`.
- Replace the three sample projects in `projects/remote/src/app/app.html`.
- Update the owner name, contact email, and career start year in `src/app/core/config/portfolio-profile.ts`.
- Update the title and SEO description in `src/index.html`.

## Build locally

Build the remote first, under the `/remote/` base path it is deployed to:

```bash
npx ng build remote --configuration production --base-href /remote/
```

Then build the host with the URL of that remote entry:

```bash
MF_REMOTE_URL=http://localhost:4201/remote/remoteEntry.js \
  npx ng build mf-first-project --configuration production
```

`MF_REMOTE_URL` is embedded in the host bundle at build time; the browser does not read it at runtime. A production host build fails if it is unset or does not end in `/remote/remoteEntry.js`. Only development builds fall back to the local remote dev server.

To try the result, serve the `dist/` directory on port `4201`, so the remote's standalone page is at `http://localhost:4201/remote/` and its entry at `http://localhost:4201/remote/remoteEntry.js`, and serve `dist/mf-first-project` on another port. The remote server must send `Access-Control-Allow-Origin`, because the host loads the remote's module scripts from a different origin.

## Deploy to GitHub Pages

The `.github/workflows/deploy-pages.yml` workflow builds both applications and publishes them together: the host at the site root and the remote under `/remote/`. It derives the remote URL from the repository owner and name.

1. Create a GitHub repository and push this project to the `main` or `master` branch.
2. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the publishing source.
3. Each push to either branch deploys the current site data and applications. The reusable `deploy-pages.yml` workflow is called by other workflows and is not manually dispatched on its own.

To fetch fresh Contentful and LinkedIn data and then deploy it, run `Update data and deploy Pages` from the **Actions** tab. This manual run invokes the fetcher and can call Apify (unless the local-only override is used, which is not set by the workflow); it is not a deploy-only action.

For a repository named `repository-name`, the site URL will be `https://<owner>.github.io/repository-name/`. The remote entry will be served from `https://<owner>.github.io/repository-name/remote/remoteEntry.js`.

> To keep the first deployment simple, the host and remote are published from the same repository to the same GitHub Pages site. Module Federation still loads the remote separately at runtime.
