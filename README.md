# Angular Portfolio with Module Federation

This personal portfolio is built from two Angular applications:

- **Host** (`mf-first-project`): the homepage, navigation, and personal content.
- **Remote** (`remote`): the project gallery, loaded by the host at runtime with Webpack Module Federation.

## Project scope

### FE — in scope

- A responsive portfolio with an introduction, skills, contact details, and projects.
- Separate Angular host and remote applications, with lazy loading through Webpack Module Federation.
- Static sample content that can be edited in the Angular templates.
- Hash-based navigation that works on GitHub Pages without server-side rewrite rules.

### BE — out of scope

This project does not include APIs, a database, authentication, server-side processing, or a backend service. Content is bundled into the frontend, and the contact action is an email link.

GitHub Pages serves static files and cannot run backend code. If APIs or dynamic data are needed later, the backend must be hosted separately and its API contract added to the frontend.

### OPS — in scope

- A GitHub Actions workflow to install dependencies, build both applications, and publish them to GitHub Pages.
- The host and remote are published to one static site: the host at the root and the remote under `/remote/`.
- The remote URL is configured using the repository owner and name.

Cloud provisioning, backend infrastructure, application secrets, logging, and server-side monitoring are not included. The host and remote are separate at runtime, but this starter releases them together through one workflow; they do not have independent deployments yet.

## Language and localization

Developer-facing documentation and code comments must be written in English. User-facing portfolio content may use other languages and can be translated. The sample portfolio copy is currently in Italian, but this project does not yet include a translation framework or translation catalogs.

## Run locally

```bash
npm ci
npm run start:mf
```

Open <http://localhost:4200>. The host runs on port `4200`; the remote runs on port `4201` and serves `remoteEntry.js`.

Use the **Projects** link to see the remote section. The route uses the URL fragment (`/#/projects`), so it also works on static hosting such as GitHub Pages without rewrite rules.

## How Module Federation works here

1. `projects/remote/webpack.config.js` exposes the `App` component as `./Component`.
2. The host's `webpack.config.js` declares the remote as an ESM module. Locally it uses `http://localhost:4201/remoteEntry.js`; the GitHub Pages workflow supplies the production URL during the build.
3. `src/app/app.routes.ts` uses a federated `import()` to load the exposed component when the `projects` route is requested.
4. Angular dependencies are shared as singletons between host and remote.

Change a project card in `projects/remote/src/app/app.html`: that content comes from the remote application, not the host template.

## Customize the portfolio

- Edit the introduction, skills, and contact details in `src/app/app.html`.
- Edit layout and styling in `src/app/app.css` and `src/styles.css`.
- Replace the three sample projects in `projects/remote/src/app/app.html`.
- Update the title and SEO description in `src/index.html`.
- Replace `ciao@example.com` with your email address.

## Build locally

```bash
npm run build -- --project remote
npm run build -- --project mf-first-project
```

## Deploy to GitHub Pages

The `.github/workflows/deploy-pages.yml` workflow builds both applications and publishes them together: the host at the site root and the remote under `/remote/`. It derives the remote URL from the repository owner and name.

1. Create a GitHub repository and push this project to the `main` or `master` branch.
2. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the publishing source.
3. Each push to either branch deploys the site. You can also start the workflow from the **Actions** tab.

For a repository named `repository-name`, the site URL will be `https://<owner>.github.io/repository-name/`. The remote entry will be served from `https://<owner>.github.io/repository-name/remote/remoteEntry.js`.

> To keep the first deployment simple, the host and remote are published from the same repository to the same GitHub Pages site. Module Federation still loads the remote separately at runtime.
