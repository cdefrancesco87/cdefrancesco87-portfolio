# Portfolio Architecture Refactoring Plan

## Purpose and Scope

Refactor the Angular portfolio into a maintainable structure inspired by Atomic Design, with clear ownership of UI, layout, pages, feature behavior, and data access.

The work must be incremental: every phase leaves both applications compiling, and each user-visible change has tests. This plan includes an intentional routing change. It does not include migrating away from Webpack Module Federation or redesigning the portfolio content.

## Progress

| Phase                                      | Status             |
| ------------------------------------------ | ------------------ |
| 0. End-to-end and visual baselines         | Done (PRs #9, #10) |
| 1. Boundaries, lint rules, style ownership | Done (PR #11)      |
| 1.5. Tailwind CSS and shared design tokens | Done (PR #12)      |
| 2. Shared UI atoms                         | Done (PR #16)      |
| 3. Site-data feature                       | Done (PR #17)      |
| 4. Layout and home-page sections           | Done (PR #18)      |
| 5. Intentional routing change              | Done (PR #19)      |
| 6. Module Federation boundaries            | Done (PR #20)      |
| 7. Document and close out                  | Done (PR #21)      |

Update this table in the pull request that completes each phase.

## Verified Current State

The sections below describe the repository before Phase 0. Later phases changed parts of it; each phase section records what it changed.

The repository currently has an Angular host and an Angular remote application, built and deployed together with Webpack Module Federation.

### Routing and host composition

- `src/app/app.routes.ts` lazy-loads `remote/Component` as the `projects` route using `loadComponent`.
- The empty route currently redirects to `projects`.
- `src/app/app.html` is the host root template. It contains the site header, hero/orbit, About content, project-section heading, footer, and a `RouterOutlet` inside the project section.
- As a result, `/` redirects to `/#/projects`, and `/projects` renders the complete host page with the remote gallery inserted inside the host project section. It does **not** currently show only the remote gallery.
- `src/app/app.ts` also owns portfolio constants, the contact URL, experience-year calculation, and document-title setup.
- `provideRouter(routes, withHashLocation())` enables hash-based routing. The header's About link currently uses a route link with the `about` fragment.

### Module Federation

- The host's `webpack.config.js` declares an ESM remote named `remote`. Its URL is `MF_REMOTE_URL`, with `http://localhost:4201/remoteEntry.js` as the local default. The production webpack config reuses this config.
- `.github/workflows/deploy-pages.yml` and the PR checks workflow derive the GitHub Pages remote URL and inject it as `MF_REMOTE_URL` when building the host.
- The remote's `projects/remote/webpack.config.js` exposes `./Component` from `projects/remote/src/app/app.ts`. `src/remotes.d.ts` types that exposed module as an Angular `Type<unknown>` named `App`.
- Both webpack configurations already share dependencies with `singleton: true`, `strictVersion: true`, and `requiredVersion: 'auto'` using `shareAll`.
- There is no explicit remote-load fallback UI. A failed remote import currently has no portfolio-specific recovery experience.

### Angular, styling, and tests

- The installed Angular core is 22.3.4 and Angular CLI is 22.3.2. The package manifest uses Angular 22 version ranges.
- The host and remote use `@angular-builders/custom-webpack:browser` and its custom-webpack dev server. The host production build has recently emitted a warning that `src/app/app.css` is slightly over the 6 kB `anyComponentStyle` warning budget; the configured error budget is 10 kB.
- Both apps have component styles. The remote also has a standalone `index.html` and bootstrap path; its `src/styles.css` is currently only a placeholder. It is intended to run independently as well as being loaded into the host.
- Angular's default emulated style encapsulation applies unless a component opts out. Global host CSS can still affect remote markup and must be checked in both runtime contexts.
- No `innerHTML` or `bypassSecurityTrustHtml` usage was found in the repository. Contentful output is currently rendered through Angular templates.
- Unit tests exist for the host and site-data components/service. Playwright end-to-end tests and visual baselines are configured. Prettier and ESLint enforce formatting and dependency boundaries.
- Some components already use `ChangeDetectionStrategy.OnPush`; it is not consistently declared on all components.

## Architecture Principles

1. **Atomic Design is for UI composition.** Do not put services, data contracts, or routing configuration into atoms, molecules, or organisms.
2. **`shared/ui` is only for genuinely reusable presentation components.** A section used only by the home page belongs to that page, not to shared UI.
3. **Page sections live under `pages/home/`.** Hero, orbit illustration, About, and a heading/link to `/projects` are Home responsibilities. Home has no projects of its own; the remote gallery appears only on `/projects`.
4. **Header and footer live under `layout/`.** The application shell renders them around the route outlet, so they remain visible on both required routes.
5. **Site data belongs under `features/site-data/`.** Keep data access, types/validation, and its UI together within the feature boundary.
6. **Dependencies flow inward.** Shared UI must not import from core, features, pages, or layout. Atoms and molecules must not inject services. Core configuration is a leaf dependency and must not import application layers.
7. **No speculative abstractions.** Add a shared component, template layer, library, or abstraction only when an actual use case justifies it.
8. **Separate behavior changes from structural moves.** The new route contract is intentional and is implemented as its own phase after component extraction.

## Proposed Host Structure

```text
src/app/
  core/
    config/
      portfolio-profile.ts
  layout/
    site-header/
    site-footer/
    app-shell/
  shared/
    ui/
      atoms/
        button/
        section-kicker/
        skill-tag/        # only with a second consumer (see Phase 2)
      molecules/
        contact-actions/  # only with a second consumer
        skill-list/       # only with a second consumer
  features/
    site-data/
      data-access/
        site-data.service.ts
        site-data.types.ts
        site-data.validation.ts
      ui/
        contentful-content/
        open-to-work-badge/
  pages/
    home/
      home.ts
      sections/
        hero/
        orbit-illustration/
        about/
        projects-link/
    projects/
      projects.ts
      remote-unavailable/
  app.routes.ts
```

Home does not own or render the remote gallery. Its projects section is only a heading and a link to `/projects`; the remote gallery is rendered only on that route. This is a destination, not a mandate to create every directory. Keep only boundaries that improve actual ownership, testability, or reuse. The remote remains an independent application under `projects/remote/`.

## Atomic Design and the Templates Level

Use the following levels where they help explain composition:

- **Atoms:** small shared visual primitives, such as a button or a skill tag.
- **Molecules:** small reusable combinations, such as contact actions or a skill list.
- **Organisms:** substantial page sections. In this application, home-only sections remain physically under `pages/home/sections/` even if they are conceptually organisms.
- **Templates:** page-layout compositions with regions/placeholders, independent of final page content.
- **Pages:** route-level content composed into the application layout.

An additional `templates/` directory is **not currently needed**. The target host has one home page and one remote gallery route, both using the same simple shell with header, footer, and route outlet. That shell belongs in `layout/app-shell/`; it does not justify a separate template abstraction. Reconsider templates only if multiple host pages need distinct, reusable layout compositions beyond that shell.

The Atomic Design term “template” is unrelated to Angular HTML template files such as `home.html`.

## Dependency Rules and Lint Enforcement

Adopt and enforce these rules:

- `shared/ui/**` may depend only on Angular/framework APIs and other permitted shared UI modules. It must not import from `core/**`, `features/**`, `pages/**`, or `layout/**`.
- `shared/ui/atoms/**` and `shared/ui/molecules/**` are presentation-only: no `inject()`, constructor service injection, or imports from core configuration/services.
- `core/**` may depend only on Angular/platform APIs and other `core/**` modules. It must not import from `shared/**`, `features/**`, `pages/**`, or `layout/**`. Keep `core/config/**` framework-independent where practical; other layers may consume its exported configuration.
- `layout/**` may compose shared UI and layout components, but must not depend on page implementations. Routes should select page content through the shell's router outlet.
- `pages/**` may compose layout-independent shared UI and feature UI. Feature services should be accessed by feature components/facades, not by generic atoms or molecules.
- `features/**` must not import from `pages/**`, `layout/**`, or another feature. Feature-to-feature imports are prohibited; if behavior must be shared, place it in an appropriate lower-level layer or establish a concrete shared abstraction without introducing a feature dependency.

ESLint with `angular-eslint` and `eslint-plugin-boundaries` enforces folder-level dependency directions, including the `core/**` restrictions and the prohibition on imports between features. The host composition-root files (`app.ts` and `app.routes.ts`) are explicitly allowed to compose application layers; imports from those layers remain subject to their own inward dependency rules. The separately built remote is outside the host-layer boundary policy. ESLint also rejects Angular `inject()` calls and constructor injection in atom/molecule paths. Keep the rules narrow and test the configuration against representative allowed and forbidden imports; do not rely on naming conventions alone.

**Exit criteria:** lint rejects shared-to-core/feature/page/layout dependencies, core-to-shared/feature/page/layout dependencies, feature-to-feature dependencies, and service injection in an atom or molecule, while valid feature and layout compositions pass.

## Angular Conventions

- Components and directives should be standalone. With the installed Angular 22 version, standalone is the default; do not add redundant `standalone: true` everywhere. Declare imports explicitly in each component.
- Use `ChangeDetectionStrategy.OnPush` consistently for UI components unless a measured, documented reason requires otherwise. Keep the host shell and route/page components compatible with the configured zoneless change detection.
- Use signal-based `input()` and `output()` APIs for new component inputs and outputs when a component has a real public API. Do not create inputs/outputs or wrapper components that are not needed.
- Follow the repository's existing file convention and do not add a `.component` suffix: use names such as `site-header.ts`, `site-header.html`, and `site-header.css`; keep the root files as `app.ts` and `app.html`, plus `app.css` only if the root needs its own styles. Use descriptive PascalCase component class names. Keep the existing `app-` selector prefix configured in `angular.json` (for example, `app-site-header`).
- Keep selectors for reusable components stable and specific; do not use element selectors for application components.
- Use semantic HTML, labels, and keyboard-accessible interaction patterns. Keep reduced-motion behavior for animation.
- Check the exact Angular 22 APIs and compiler behavior during implementation; do not copy conventions from older Angular versions that require explicit standalone metadata.

## Implementation Phases

Each phase must leave the host and remote compiling. Do not begin a later phase while the current phase's exit criteria are failing.

### Phase 0: Add end-to-end and visual baselines before moving code

- Add Playwright end-to-end tooling and a deterministic host/remote test setup. Playwright was not installed before this phase.
- Capture reference screenshots of the current desktop and mobile layouts before component extraction. Generate baseline and later reference screenshots in the same pinned CI environment (same browser/Playwright versions, OS/container image, fonts, viewport, and stable test data); do not generate committed goldens on a developer workstation. Pause animations or use deterministic animation controls to avoid flaky image diffs.
- Separate baseline generation from routine visual verification:
  - Add a dedicated manual workflow, for example `.github/workflows/visual-baselines.yml`, triggered by `workflow_dispatch`. Pin the runner/container image, Playwright package and browser versions; use deterministic fixture data and fixed viewport settings; start both host and remote; generate baseline screenshots without updating or committing repository files automatically; and upload them as a named, retained artifact. Document how a maintainer downloads, reviews, copies the generated images into the tracked Playwright snapshot directory, and commits them.
  - Add screenshot comparison to the regular e2e job run on relevant pull requests. Run against the committed baselines in the same pinned CI environment; fail the job on unexpected visual diffs; and upload the actual, expected, and diff images as a named artifact when the comparison fails (or always if the runner supports it without obscuring failures).
- Do not have either workflow push or commit screenshot changes automatically. The committed baseline is updated only after a maintainer reviews CI-generated images and accepts the change.
- Add end-to-end assertions for the current host and remote content, header/footer, orbit interactions, responsive layout, and remote loading.
- Record baseline URL behavior, including the current `/#/projects` redirect and current header anchor URL, so the intentional routing change can be reviewed explicitly.

**Exit criteria:** Playwright can run the relevant host/remote flows locally and in CI; the manual workflow reproducibly generates downloadable baseline screenshots; the regular e2e job compares against committed baselines, fails on unexpected diffs, and uploads actual, expected, and diff images; the initial baseline screenshots and tests are committed; the host and remote builds still pass.

### Phase 1: Define boundaries, lint rules, and style ownership

- Add and verify the dependency lint rules above.
- Move `OWNER_NAME`, `CONTACT_EMAIL`, and `CAREER_START_YEAR` out of `src/app/app.ts` into `core/config/portfolio-profile.ts`. Put pure derived values such as the contact URL and experience-years calculation in this configuration module (or a small pure profile helper within `core/config/` if needed). Keep document-title setup in the app shell/root as an Angular platform side effect that consumes the core values.
- Inspect Angular encapsulation and selectors before moving any global rules. Avoid `::ng-deep` as a shortcut.
- Review current host and remote `anyComponentStyle` budgets. Reduce oversized component styles or adjust a budget only with an explicit size rationale; do not hide regressions by raising the threshold automatically.

**Exit criteria:** boundary rules are enforced; the profile values have a single source of truth and focused tests; global and component style ownership is documented, with home-specific orbit styles remaining in `src/styles.css` until the orbit component is extracted in Phase 4; both builds pass without introducing a new CSS budget warning.

### Phase 1.5: Adopt Tailwind CSS and shared design tokens

Replace hand-written component classes with Tailwind CSS v4 utilities built on one shared token theme, before any components are extracted, so Phase 2 onward builds on utilities and no CSS is moved twice.

- **Tokens are the cross-application contract, not components.** `theme/tokens.css` at the workspace root is the single source of truth. Both apps import it at build time; nothing is shared at runtime through Module Federation. It replaces Tailwind's default palette with a curated `@theme static` set, so every token is always emitted as a CSS custom property even if the current app does not use it.
- **Two token layers.** Raw palette values (`--palette-*`) are not exposed as utilities. Semantic tokens (`--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-accent`, plus fonts and recurring type sizes) are the only colour names components use. A future theme, such as dark mode, overrides only the semantic tokens under a selector; both apps follow at runtime without a rebuild.
- **Host:** `src/styles.css` imports Tailwind (preflight and utilities, scanning only `src/`) and the tokens. `theme/base.css` wraps preflight and resets its `line-height: 1.5` on `html` to `normal`, to keep today's typography. Only page owners (the host, and the remote when standalone) import it.
- **Remote:** the exposed component's stylesheet references the tokens without emitting them and generates its own utilities. Angular's emulated encapsulation scopes them to the remote, so the remote is self-contained and deploys independently: the host never scans remote source. The remote's standalone `styles.css` adds preflight and emits the tokens; the exposed component never includes preflight. Embedded, the remote reads the host's token values.
- **Token compatibility:** tokens are additive. Do not rename or remove a token that a deployed remote may use; deprecate it first.
- **No bracketed arbitrary values in the remote.** Angular's emulated encapsulation corrupts selectors containing escaped brackets (`.text-\[0\.5rem\]` becomes an unmatched placeholder), so such a rule silently stops applying. The remote names every one-off value in a local `@theme inline` block instead, `npm run lint` rejects bracketed values in the remote's templates and TypeScript, and CI scans the remote's production build for the mangled-selector placeholders, which catches the cases the source check cannot see. The host is unaffected because its utilities are global.
- Keep bespoke CSS only where utilities would be less clear: the orbit geometry, keyframes, and the `:has()` hover-card states. That CSS uses token variables. Illustration-only colours in the remote mock-ups stay local to the remote.
- **Remote style budget.** The remote's component stylesheet is now the remote's entire style payload (its utility layer). It grew from 4.7 kB to about 11.6 kB minified (1.5 kB to 2.7 kB gzipped), so the remote's `anyComponentStyle` budget is 12 kB warning and 16 kB error. The host budget is unchanged at 6 kB and 10 kB. That leaves under 1 kB of headroom on purpose: if the remote crosses the warning, or grows into several components, generate its utilities once rather than per component instead of raising the budget again.
- Tailwind's `hover:` variants apply only on devices that support hover (`@media (hover: hover)`); hover states no longer stick after a tap on touch screens.
- No visual change in this phase. Values that nearly but not exactly match a token (for example the remote's `#7969cf` against the accent `#7769c8`) keep their exact values. Unifying them is a separate, reviewed visual change with new CI baselines.

**Exit criteria:** no component-specific class remains where a utility expresses the same style; both apps import the same token file; the remote renders correctly standalone and embedded; both production builds pass without new style-budget warnings; lint, unit, e2e, and CI visual comparisons pass against the existing baselines.

### Phase 2: Extract only genuinely reusable shared UI

- Extract a button, section kicker, skill tag, contact action group, or skill list only if it has multiple actual consumers or a clear independently testable presentation responsibility.
- Place these components in `shared/ui/atoms` or `shared/ui/molecules` according to their composition level.
- Style them with Tailwind utilities and semantic tokens from Phase 1.5.
- Keep home-specific content and sections out of `shared/ui`.
- Decision from reviewing the current markup: extract `Button` (an attribute component on anchors, `a[appButton]`, with a `variant` input of `primary` or `secondary`) and `SectionKicker` (`app-section-kicker`, projected content). Each has two consumers in the host. Do not extract a skill tag, skill list or contact actions: each has a single consumer, and the remote's project tags belong to a separately built application. The `skill-tag/`, `skill-list/` and `contact-actions/` folders in the proposed structure stay unbuilt until a second consumer appears.

**Exit criteria:** extracted components have focused tests and no core/feature/page/layout dependencies; both applications compile and existing screenshots remain equivalent.

### Phase 3: Organize the site-data feature

- Move the service and data types under `features/site-data/data-access/`. The shape validation currently lives inside `site-data.service.ts`; move it into `site-data.validation.ts` with its own tests, without changing what it accepts or rejects.
- Give each UI component its own folder (`ui/contentful-content/`, `ui/open-to-work-badge/`), following the file convention: `contentful-content.ts`, not `contentful-content.component.ts`.
- Move Contentful rendering and the open-to-work badge under `features/site-data/ui/`.
- Extract the Contentful-to-display transformation into focused helpers only if it improves testing or readability; preserve linked-entry/asset resolution and safe URL validation.
- Keep service injection within the feature's data/UI boundary.
- Continue rendering data through Angular templates. If HTML injection is ever required, sanitize untrusted Contentful content and do not use `bypassSecurityTrustHtml` as a shortcut.

**Exit criteria:** loading, loaded, and error states have tests; Contentful references render correctly; no shared primitive imports the feature; both builds and existing end-to-end flows pass.

### Phase 4: Extract layout and home-page sections

- Extract `layout/site-header/` and `layout/site-footer/`, but keep their placement in the existing root composition during this phase. Do not create a shell that owns the route outlet yet.
- Create `pages/home/` and move the hero, orbit illustration, About section, and projects-section content into page-owned sections.
- Keep each section's template, styles, and behavior cohesive. The orbit component owns orbit geometry, animation, hover cards, keyboard behavior, and reduced-motion handling. Move the orbit rules from `src/styles.css` (hover-card states) and `src/app/app.css` (geometry, keyframes, orbit media queries) into the orbit component's styles, keeping only genuinely global rules in the global stylesheet. The `:has()` hover-card rules work under emulated encapsulation only if every element they match is in the orbit component's own template; check this before moving them.
- In this transitional phase, keep the projects section's heading, link, remote outlet, and federation note together. Home does not own project cards; the outlet remains inside this projects section.
- Preserve the current route mapping and visible output exactly. Do not create `layout/app-shell/`, move the router outlet, or implement the new route mapping yet.

**Exit criteria:** home-only sections are under `pages/home/`; orbit-specific styles are owned by the orbit component and no longer live in `src/styles.css`; header/footer components are under `layout/` but remain in their current rendered positions; the outlet remains inside the projects section; old routes, visible output, screenshots, and behavior tests remain equivalent; both apps compile without new style-budget warnings.

### Phase 5: Apply the intentional routing change

Change the host route model after component extraction. This is an intentional user-visible behavior change, not part of structural extraction:

- `/` renders `pages/home/` with hero, orbit, About, and a projects section containing only a heading and a link to `/projects`. Home has no projects of its own and must not render the remote gallery.
- `/projects` renders the lazily loaded remote gallery inside the persistent host layout. The host projects page provides an accessible top-level heading (for example, “Progetti”) and keeps the existing federation note alongside it, outside the remote component. Keep `loadComponent` (or an equivalent lazy route boundary) and do not eagerly import the remote.
- Remove the `{ path: '', redirectTo: 'projects' }` redirect.
- Add a wildcard (`**`) route after the explicit routes that redirects to Home. Add an e2e test for an unknown path that verifies it ends at Home, keeps the shared header/footer, and does not load the remote gallery.
- Keep `withHashLocation()` and use canonical browser URLs `/#/` for Home and `/#/projects` for the gallery.
- Create `layout/app-shell/` now and place the persistent header, a single shared route outlet, and footer in it. Move the router outlet out of the projects section and into the shell; header and footer must appear on both routes.
- Keep the home projects heading and its link on `/`; do not render project cards or the federation note there. On `/projects`, render the accessible page heading and federation note in the host, outside and alongside the remote outlet; do not move either into or duplicate them inside the remote component.
- Make the About anchor link work from either route. Use an Angular route link to `/` with the `about` fragment (rendered under hash routing as `/#/#about`) and configure anchor scrolling (`withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })`). The Home page must render the element with `id="about"`. From `/projects`, navigation must activate Home first and then scroll to About. Also handle activation when the current URL is already `/#/#about`: if the router treats it as same-URL navigation and does not emit a new navigation/anchor scroll, explicitly scroll the existing About target into view. Browser Back must restore the prior route/scroll state.
- Update Playwright tests for the new contract: `/` shows the home sections and heading/link to `/projects`, but no project cards, remote gallery, or federation note; `/projects` shows the host-owned accessible heading and federation note outside the lazily loaded remote gallery, without home-only sections; shared header/footer remain on both; an unknown route redirects to Home without loading the remote; clicking About from `/projects` lands on Home and scrolls to the target; clicking About while already at `/#/#about` after scrolling away scrolls back to the About section; direct hash URLs and browser Back/Forward work.
- Update reference screenshots to reflect the intentional route change. Generate them with the manual visual-baselines workflow, have a maintainer review them, and commit them in the Phase 5 pull request; git history keeps the previous baselines. Do not merge Phase 5 until a maintainer has reviewed the new screenshots.

**Exit criteria:** all listed route, wildcard, and anchor e2e tests pass in CI; both host and remote build; the remote remains lazy and renders only on `/projects`; `/projects` has a host-owned accessible heading and federation note outside the remote component; the Home projects link targets the gallery route and Home has no project cards, remote gallery, or federation note; header/footer remain on both routes; hash routing works on GitHub Pages paths; no empty-route redirect remains.

### Phase 6: Harden Module Federation boundaries and failure behavior

- Keep the host and remote's shared Angular dependencies aligned. Both configs already use singleton sharing, strict version checks, and automatic required versions. Preserve those settings for Angular runtime packages (`@angular/core`, `@angular/common`, `@angular/router`, and related packages actually consumed across the boundary); verify the resolved versions and ensure the remote does not bundle a second Angular runtime.
- Avoid blindly sharing every dependency if it is not consumed across the boundary; document any change from `shareAll` and test it against both builds.
- Formalize the remote contract without renaming its existing exported `App` component: preserve the `./Component` exposure and its TypeScript module declaration, document that the exposed value is the remote's standalone Angular component type, and define any supported inputs/outputs if they are introduced. The host must treat this as the only supported API and must not reach into remote internals.
- Keep remote URL configuration environment-specific: local development may default to `http://localhost:4201/remoteEntry.js`; CI/Pages supplies the deployment URL via `MF_REMOTE_URL`. A production host build without `MF_REMOTE_URL` must fail explicitly; the localhost fallback is development-only. Validate that the production variable is present and that the generated URL uses the repository base path.
- Add a build-level check that a production host build with `MF_REMOTE_URL` unset fails with a clear configuration error, while a production build with a valid `MF_REMOTE_URL` succeeds. Also verify that the development build continues to use its localhost default.
- Document the local production-build command explicitly. Build the remote first:

  ```sh
  npx ng build remote --configuration production --base-href /remote/
  ```

  In `angular.json`, the remote project name is `remote` and its output path is `dist/remote`; the host project name is `mf-first-project` and its output path is `dist/mf-first-project`. Serve the remote output at the `/remote/` URL path so its standalone page and chunks resolve under the configured base href. For example, serving the workspace `dist/` directory as the static server root on port 4201 makes `dist/remote/index.html` available at `http://localhost:4201/remote/` and `dist/remote/remoteEntry.js` at `http://localhost:4201/remote/remoteEntry.js`. Verify the emitted entry and chunk URLs under this mount before treating the production-mode integration test as valid.

  Build the host with the production remote URL:

  ```sh
  MF_REMOTE_URL=http://localhost:4201/remote/remoteEntry.js \
    npx ng build mf-first-project --configuration production
  ```

  Explain that `MF_REMOTE_URL` is embedded during the host build, not read as a browser runtime setting. A missing value must be rejected for production builds rather than silently falling back to localhost; only development builds may use the localhost default. In CI/Pages, continue to inject the deployed remote URL at build time.

- Add an explicit remote-load error experience for network, 404, or version mismatch failures. Show an accessible message with a retry action, report the actual failure through the existing error reporting path (or console until one exists), and do not silently substitute an empty gallery. Retry must reload the current page so the browser requests the remote entry and chunks again; do not promise recovery by retrying a cached rejected dynamic import in place.
- Add a deterministic Playwright recovery test: simulate the remote entry failing, assert the accessible error and retry control, restore the remote response, activate retry, and assert that the page reloads and the gallery is visible once the remote is available again.
- Test the remote standalone at its own local URL and embedded in the host at `/projects`; verify it uses the intended styles in both contexts. There is no standalone remote screenshot yet: add one through the visual-baselines workflow, reviewed like any new baseline.

- Outcome:
  - Shared dependencies stay on `shareAll`. Replacing it with an explicit list of the packages either app imports produced identical host and remote production builds, because webpack only emits shared chunks for packages that are imported. Both apps resolve `@angular/*` 22.3.4 from the same `node_modules`, and on `/projects` each Angular package is defined by exactly one loaded chunk.
  - The host now loads the remote with `remoteType: 'import'`. The previous `module` type made `main.js` import `remoteEntry.js` statically, so an unreachable remote stopped the host from starting on every route, and no error page could render. Webpack needs `output.environment` to declare `import()` and async-function support for this, because Angular sets its target to `es2015`.
  - `webpack.prod.config.js` rejects a missing `MF_REMOTE_URL`, or one that is not an http(s) URL ending in `/remote/remoteEntry.js`. `scripts/webpack-config.test.js` covers both configs and runs in the pull-request checks. The workflows derive the Pages remote URL and the host `--base-href` from the same base path.
  - The remote-load error page lives in `pages/projects/remote-unavailable/`. The `Button` atom now also applies to native buttons (`button[appButton]`) for its retry action.
  - The standalone remote screenshots are `remote-standalone-{desktop,mobile}`. An e2e test also compares the remote's card styles standalone and inside the host.

**Exit criteria:** both webpack builds succeed with strict version validation when correctly configured; a production host build without `MF_REMOTE_URL` fails with the expected clear error; development retains its localhost default; the existing exposed `App` contract remains unchanged, typed, and tested; local and Pages remote URLs are validated; failure and page-reload recovery are user-visible and the gallery recovery test passes; standalone and host-integrated styles both pass visual checks.

### Phase 7: Document and close out

- Update the README with the implemented host structure, route behavior, anchor behavior, remote contract, and local/production remote URL configuration.
- Remove transitional composition and unused files only after reference and dependency checks.
- Review the complete diff for unrelated changes.

- Outcome: the README documents the host structure, routes and anchor behaviour; Phase 6 documented the remote contract and remote URL configuration. A reference check found no unused host files and no references to removed paths. The root `App` stays as a thin component that sets the document title and renders `layout/app-shell/`, which owns the primary router outlet. The only other outlet is the child outlet in `pages/projects/` that hosts the lazily loaded remote. The remote's empty route table (`projects/remote/src/app/app.routes.ts`) is part of the remote's standalone bootstrap, outside this host refactor, and is left as is.

**Exit criteria:** README matches the code; no transitional outlet or duplicate page composition remains; lint, unit tests, Playwright, host build, remote build, and visual checks pass.

## Styling and Rendering Considerations

- Angular's default emulated encapsulation scopes component styles, but host global CSS can still match remote elements. Avoid broad global selectors and test both standalone and embedded remote rendering.
- The remote must not rely on host-only CSS variables, resets, or selectors. Its only dependency on the host's styling is the shared token contract in `theme/tokens.css` (see Phase 1.5), which it also emits itself when standalone. Illustration-only values stay in the remote's `@theme inline` block.
- Check whether host-level stacking contexts, transforms, opacity, or overflow clip the remote or orbit cards. Keep overlay stacking scoped and intentional.
- No `innerHTML` use exists today. If a future feature renders Contentful rich text as HTML, sanitize through Angular's supported mechanisms and test scripts, unsafe URLs, and embedded markup. Never trust raw CMS HTML.
- The `anyComponentStyle` warning/error budgets are 6 kB/10 kB for the host and 12 kB/16 kB for the remote, whose single component stylesheet carries its whole utility layer (see Phase 1.5). Track generated component-style size for both applications; global styles are not counted by this component-style budget and should be tracked separately in emitted bundle-size checks, not used to hide oversized component styles.

## Future Work: Webpack Builder Deprecation

The current host and remote use Angular custom-webpack builders for Webpack Module Federation, and Angular has emitted deprecation warnings for the Webpack browser builder. Migrating to Angular's newer application builder is **out of scope** for this refactor because the current Federation setup depends on custom Webpack configuration.

Track a separate future investigation to evaluate supported Module Federation integrations with the Angular application builder, compatibility of the current plugin, output/deployment changes, and migration testing. Do not mix that migration into these architecture and routing changes.

## Verification Checklist

For every phase:

- Run Prettier and the new ESLint boundary rules.
- Run unit tests, Playwright e2e tests, and visual screenshot comparisons relevant to the change.
- Build host and remote independently using production configuration.
- From Phase 6: verify that a production host build fails clearly when `MF_REMOTE_URL` is unset, succeeds when it is set, and that development alone uses the localhost fallback.
- Verify remote loading from local development and the production-style `MF_REMOTE_URL`.
- Before Phase 5: verify that `/` still redirects to `/#/projects` and the About anchor still works. From Phase 5: verify `/`, `/projects`, anchor navigation from both routes, direct hash URLs, Back/Forward behavior, shared header/footer on both routes, and that the remote gallery appears only on `/projects`.
- Verify responsive states, orbit radii/orientation, hover-card pointer transfer, keyboard focus, and reduced-motion behavior.
- Verify Contentful and availability UI in loading, loaded, and error states.
- Verify the remote standalone and within the host, including CSS isolation and absence of clipping/stacking regressions.
- Generate and compare reference screenshots in the same pinned CI environment; do not create or update visual goldens on a different local environment. Accept a visual diff only when baseline and candidate images were produced by that same CI environment.
- Check component-style budgets and review changes to shared dependencies.
- Confirm each phase leaves the repository buildable before proceeding.

## Out of Scope

- Replacing Angular or changing the host/remote deployment model.
- Migrating away from Webpack custom builders in this refactor.
- Changing data providers, generated JSON shape, or data-fetch workflows.
- Introducing a cross-application shared UI package without a concrete reuse case.
- Adding a templates layer before multiple real page-layout compositions need it.
