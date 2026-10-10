# CAD Institute of Technology

The website and staff dashboard for CAD Institute of Technology, Nigeria.

- **Public website**: programmes, CAD Tech Bootcamps, corporate training, the Digital Hub & Tech Boutique, admissions and registration forms, news and events, student projects, and certificate verification (`/verify`).
- **Staff dashboard** (`/dashboard`): enquiries and follow-ups, learners, enrolments, fees with printable receipts, certificates of completion, Hub & Boutique sales and stock, courses and cohorts, all website content and FAQs, reports, search, a shared task list, team roles and permissions, an activity log, and full backups. Staff guide: `/dashboard/guide`.

Built with Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, GSAP and Supabase (Postgres, Auth, Storage).

## Getting started

```bash
pnpm install
cp .env.example .env.local   # then fill it in (see below)
pnpm dev                     # http://localhost:3000
```

1. Create the database: open Supabase → **SQL Editor** → **New query**, paste all of `supabase/setup.sql` and press **Run**. (Or put `SUPABASE_DB_URL` in `.env.local` and run `pnpm db:setup`.)
2. Open `/dashboard`. The first visit asks you to create the first administrator; that page closes once one exists.
3. Add the rest of the team under **Team**, and decide what each role can see or change under **Roles & permissions**.

Until the database is set up, the public site shows the built-in content in `src/content`, so it never breaks.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public address. Used for metadata, the sitemap and the QR code on printed certificates, so set the real domain in production. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (anon) key. Safe in the browser: row-level security limits it to published content and form submissions. |
| `SUPABASE_SECRET_KEY` | Supabase secret (service-role) key. **Server only**: used to create and manage staff accounts. Never commit or expose it. |
| `SUPABASE_DB_URL` | Optional. Database connection string for `pnpm db:setup`. |
| `TEST_DATABASE_URL` | Optional, developers only. A local Postgres for `pnpm db:test`. |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GSC_VERIFICATION` | Optional Google Analytics and Search Console. |

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Develop, build and serve. |
| `pnpm lint` | ESLint. |
| `pnpm db:seed-sql` | Regenerates the starting content and `supabase/setup.sql` from `supabase/migrations`. |
| `pnpm db:setup` | Applies `supabase/setup.sql` to `SUPABASE_DB_URL`. |
| `pnpm db:test` | Runs the database security tests on a throwaway local database. |
| `pnpm cf:build` / `pnpm cf:preview` / `pnpm cf:deploy` | Cloudflare build, local preview in Cloudflare's runtime, and deploy (Linux, macOS or WSL only). |

## Where things live

- `src/app`: public pages; `src/app/dashboard`: the staff dashboard.
- `src/lib/data.ts`: how public pages read content (cached; refreshed when the dashboard saves).
- `src/lib/dashboard/resources.ts`: every dashboard module described as data (list columns, form fields, permissions). Most new modules are a table plus an entry here.
- A new dashboard page folder also needs a `loading.tsx` (one line re-exporting a placeholder from `src/components/dashboard/skeletons.tsx`), so clicks show something at once. Without it, `pnpm dev` reports an "Instant" issue for that page.
- `src/lib/access.ts` and `src/lib/auth.ts`: roles and permission areas.
- `src/lib/accreditation.ts`: the only place that decides any NSQ wording; nothing is shown without management authorisation (and evidence for "approved").
- `supabase/`: the database. See [supabase/README.md](supabase/README.md).

## Hosting (Cloudflare)

The site runs on Cloudflare Workers through OpenNext (`open-next.config.ts`, `wrangler.jsonc`). Pushes to `main` are built on Linux by GitHub Actions (`.github/workflows/cloudflare.yml`); the run keeps the built bundle, and deploys it when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set as repository secrets. Build values come from the repository secrets `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the variable `NEXT_PUBLIC_SITE_URL`; the server-only `SUPABASE_SECRET_KEY` is a Worker secret (`wrangler secret put SUPABASE_SECRET_KEY`). Cached pages and content-refresh records live in Workers KV, so dashboard edits go live without a redeploy (within about a minute). The Cloudflare bundle can't be built on plain Windows.

## Going live checklist

- Set the environment variables on the host, with `NEXT_PUBLIC_SITE_URL` as the real domain.
- In Supabase → **Authentication**, turn off "Allow new users to sign up" (staff are added from the dashboard) and set the Site URL to the real domain.
- Run `supabase/setup.sql`, create the first administrator, add contact details under **Settings**.
- If the Supabase keys were ever shared (for example in a chat), rotate them in Supabase → Project Settings → API and update the environment.
- Download a full backup from **Settings → Backup** every month.
