# Task Manager

A small task manager built with [Astro](https://astro.build) 7 and deployed to
[Cloudflare Workers](https://developers.cloudflare.com/workers/).

- Sign up, sign in and sign out with email and password.
- Each user creates, completes and deletes their own tasks.
- Every page is rendered on demand; `/` is only reachable when signed in.

## How it works

| Piece    | Choice                                                                                   |
| -------- | ---------------------------------------------------------------------------------------- |
| Hosting  | Cloudflare Workers through `@astrojs/cloudflare` (`wrangler.jsonc`)                      |
| Database | Cloudflare D1 (SQLite) queried with Drizzle ORM; SQL migrations live in `migrations/`    |
| Auth     | Hand-written: PBKDF2 password hashes and a `sessions` table behind an HTTP-only cookie   |
| API      | JSON routes in `src/pages/api/` (`/api/tasks`, `/api/auth/*`, `/api/health`)             |
| Pages    | `/`, `/sign-in`, `/sign-up`; `/` loads its tasks by calling `GET /api/tasks` over HTTP   |

`src/middleware.ts` resolves the signed-in user for every request and redirects signed-out
visitors of `/` to `/sign-in`. The browser changes data by calling the same JSON API.

The site name and the support email in the footer come from `PUBLIC_SITE_NAME` and
`PUBLIC_SUPPORT_EMAIL` in `.env`. They are public values inlined at build time, so the file is
committed. Do not put secrets in it; use `.dev.vars` locally and `wrangler secret put` in production.

## Run locally

Requires Node.js 22.23 or later. No Cloudflare account is needed: D1 runs locally inside
`workerd` and stores its data in `.wrangler/`.

```sh
npm install
npm run db:migrate   # create the local D1 database
npm run dev          # http://localhost:4321
```

To run the production build locally:

```sh
npm run build
npm run preview -- --port 4102
```

Other scripts: `npm run check` type-checks the project, and `npm run db:generate` writes a new
migration after `src/db/schema.ts` changes.

## Deploy

The app deploys as a single Worker with static assets and a D1 binding named `DB`.

```sh
npx wrangler login
npm run deploy              # astro build && wrangler deploy
npm run db:migrate:remote   # apply migrations/ to the production database
```

`wrangler.jsonc` has no `database_id`, so the first `wrangler deploy` creates the D1 database
(`task-manager-astro`) and writes its id back to the file; commit that change. With
[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), use `npx astro build`
as the build command and `npx wrangler deploy` as the deploy command.
