# Adarsh Kumar — Portfolio

Personal portfolio and technical writing site built with Next.js. It presents selected software projects, case studies, engineering articles, activity, and contact links.

**Live site:** [adshkumar.is-a.dev](https://adshkumar.is-a.dev/) · **Resume:** [PDF](./public/Adarsh-Kumar-Resume.pdf) · **GitHub:** [@Adshkumar](https://github.com/Adshkumar) · **LinkedIn:** [Adarsh Kumar](https://www.linkedin.com/in/adarsh-kumar62041/)

## What’s here

- **Project portfolio:** experience, project summaries, and detailed case studies.
- **Technical articles:** Markdown content rendered into statically generated article pages, with syntax highlighting and mathematical notation.
- **Activity:** repository commit history and LeetCode submissions displayed as contribution calendars.
- **Visitor counter:** an optional Cloudflare Worker and SQLite-backed Durable Object provide a persistent browser-count total.
- **Static delivery:** Next.js App Router with static export; the production build is written to `out/`.

## Selected work

| Project | Summary | Stack |
| --- | --- | --- |
| [Notro](https://apps.microsoft.com/detail/9PB2K096PHCQ) | Windows desktop companion for live activities, quick controls, and local productivity tools. | C#, .NET 8, WPF, Win32 |
| [r0](https://r0-ide.vercel.app/) | Cross-platform code editor combining AI workflows, terminal, Git, and database tools. | Rust, TypeScript, CodeMirror, SQLite |
| [Finance Tracker](https://github.com/Adshkumar/Finance-Tracker) | Mobile budgeting app with transaction tracking, receipt scanning, and spending insights. | React Native, Expo, Supabase, PostgreSQL |
| [PurseWar](https://www.iplauction.site/) | Real-time multiplayer cricket auction with synchronized bidding and team management. | React, Firebase, Supabase |

More projects and implementation details are available on the [portfolio](https://adshkumar.is-a.dev/) and its [case studies](https://adshkumar.is-a.dev/experience).

## Architecture

```text
src/app/ + src/components/ + src/config/
                  │
                  ├── Next.js build ──> out/ ──> static hosting
                  ├── content/articles/ ──> validated, rendered article pages
                  └── public/data/ ──> activity data loaded by the UI

Browser ──> Cloudflare Worker ──> Durable Object ──> SQLite
```

- **Application:** routes and metadata live in `src/app/`; reusable interface components are in `src/components/`; portfolio and case-study data are in `src/config/`.
- **Articles:** `src/lib/articles.mjs` validates frontmatter, slugs, links, and local image assets, then renders Markdown with Marked, KaTeX, and Highlight.js. Article routes, RSS, and sitemap are generated as part of the site build.
- **GitHub activity:** a scheduled Actions workflow runs `scripts/update-github-commits.mjs` and updates `public/data/github-commits.json`. Commit SHAs are deduplicated across accessible repositories and branches for the previous and current calendar years.
- **Visitor count:** the browser stores a random identifier in local storage. The Worker hashes it with SHA-256 before the Durable Object stores it. The counter is optional; the rest of the site works without it.

## Technology

| Area | Technologies |
| --- | --- |
| Application | Next.js 16 App Router, React 19 |
| Language | JavaScript, JSX, CSS |
| Article rendering | Marked, KaTeX, Highlight.js |
| Build and checks | npm, ESLint, Node.js test runner |
| Optional visitor service | Cloudflare Workers, Durable Objects, SQLite |
| Deployment automation | GitHub Actions, GitHub Pages |

## Run locally

### Requirements

- Node.js 20.9 or later
- npm

### Install and start

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The visitor counter requires a deployed Worker URL. To enable it locally, create `.env.local`:

```dotenv
NEXT_PUBLIC_VISITOR_COUNTER_URL=https://<worker-host>/count
```

This URL is public client-side configuration, not a secret. Leave it unset to run the site without the counter.

### Quality checks

Run the checks relevant to your change:

```bash
npm run lint
npm run validate:articles
npm run test:articles
npm run test:visitor-counter
npm run build
```

`npm run build` creates the static site in `out/`. The build can be served by a static host; GitHub Actions is configured to publish it to GitHub Pages.

## Content and configuration

- **Profile, experience, skills, and links:** update [`src/config/portfolio.js`](./src/config/portfolio.js).
- **Project case studies:** update [`src/config/caseStudies.js`](./src/config/caseStudies.js).
- **Articles:** add Markdown files under [`content/articles/`](./content/articles/). Follow the [article authoring guide](./content/articles/README.md), then run `npm run validate:articles` and `npm run test:articles`.
- **Article images:** place local assets under `public/articles/` and reference them with `/articles/...` paths.
- **Public data and media:** add or update appropriate files under `public/`.

Only articles with `published: true` are included in generated public routes and metadata.

## Deployment and integrations

### Static site

The GitHub Pages workflows build the project on pushes to `main` and publish the `out/` directory. They pass the repository Actions variable `VISITOR_COUNTER_URL` into the build as `NEXT_PUBLIC_VISITOR_COUNTER_URL`. If the counter is not deployed, the variable can be omitted.

### Visitor counter and insights

Deploy the Worker from the repository root:

```bash
npx wrangler@latest login
npx wrangler@latest deploy --config visitor-counter/wrangler.toml
```

Set `VISITOR_COUNTER_URL` in the repository’s Actions variables to the deployed endpoint ending in `/count`. For local development, use the same endpoint in `.env.local` as shown above. The Worker’s `ALLOWED_ORIGINS` list is configured in [`visitor-counter/wrangler.toml`](./visitor-counter/wrangler.toml); update and redeploy it if the site’s origin changes.

The counter stores a hash of the browser-generated identifier rather than the identifier itself. It does not collect names or email addresses. Clearing local storage or using another browser creates a new identifier. The footer shows public, seven-day totals and popular internal pages. For this report, daily visitor hashes and aggregated page counts are retained for 30 days; page paths are not connected to individual visitor hashes, and the app does not collect IP addresses, user agents, referrers, or individual browsing trails. The lifetime unique-browser counter retains its hashes. This is a lightweight analytics system, not a fraud-resistant one; a caller can fabricate identifiers, and Cloudflare may process normal connection metadata to deliver the service.

### GitHub commit activity

The `Sync GitHub commit totals` workflow runs every 15 minutes and can also be started manually. To enable it, configure the repository Actions secret `CONTRIBUTIONS_TOKEN`:

- The token must authenticate as `Adshkumar` and have access to the repositories to include.
- It needs permission to update `public/data/github-commits.json` in this repository.
- Never commit the token or expose it in client-side configuration.

The displayed GitHub metric counts commits authored by the account. It does not count issues, pull requests, or reviews. LeetCode activity is fetched from a public calendar service and may be unavailable or stale if that service is down.

## Repository layout

```text
.github/workflows/  Build, deployment, and commit-sync workflows
content/articles/   Article Markdown and authoring guide
public/             Static assets, article images, and generated activity data
scripts/            Article validation and GitHub data synchronization
src/app/            Routes, layouts, metadata, RSS, and sitemap
src/components/     Shared UI components
src/config/         Portfolio and case-study content
src/lib/            Article parsing, validation, and rendering
tests/              Article, RSS, and visitor-counter tests
visitor-counter/    Cloudflare Worker and Durable Object
```

## Contact

- Email: [adarshkr.me62@gmail.com](mailto:adarshkr.me62@gmail.com)
- LinkedIn: [Adarsh Kumar](https://www.linkedin.com/in/adarsh-kumar62041/)
- GitHub: [@Adshkumar](https://github.com/Adshkumar)
- LeetCode: [Adarsh_kumar62041](https://leetcode.com/u/Adarsh_kumar62041/)
- X: [@Adshkumar62](https://x.com/Adshkumar62)
