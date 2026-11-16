# Database

Everything the website and dashboard store lives in Supabase (Postgres, Auth, Storage). This folder holds the whole database definition.

| File | Contents |
| --- | --- |
| `migrations/20261010000000_foundation.sql` | Helpers, staff roles, permission areas, staff profiles, the activity log. |
| `migrations/20261010000100_website.sql` | Website content: programmes, bootcamps, tracks, instructors, cohorts, Hub services, Boutique products, news, projects, testimonials, FAQs, settings, the accreditation guard. |
| `migrations/20261010000200_operations.sql` | Enquiries, newsletter, learners, enrolments, payments, sales, certificates, tasks, reply templates, and the summary views. |
| `migrations/20261010000300_security.sql` | Row-level security for every table, API grants, file storage buckets, the schema version. |
| `migrations/20261010000900_seed.sql` | Starting content (generated; runs only once). |
| `migrations/20261116000000_go_live.sql` | Go-live update: qualification types (ND, professional certificates), the ND accreditation wording (admin-only, hidden until authorised; certificates can never say NBTE), delivery format and fees, instructor qualifications and expertise, software/AI/cybersecurity project categories, the Student Login link and facility photos, plus the ND and certificate programmes (added once). |
| `setup.sql` | All of the above in order: the one file to paste into the SQL editor (generated). |
| `tests/stub.sql` | Stand-ins for Supabase's roles, auth and storage, used only by `pnpm db:test`. |

## Setting up or updating

Paste the whole of `setup.sql` into Supabase → **SQL Editor** → **New query** and press **Run** (or use `pnpm db:setup` with `SUPABASE_DB_URL`).

It is safe to run again at any time: it creates what is missing, refreshes functions, triggers and security rules, and never duplicates, overwrites or restores data. The starting content and default permissions are applied once only, so content and permissions changed in the dashboard are kept.

## How security works

- The public website uses the publishable key. It can read **published** content and submit forms (enquiries, newsletter), nothing else.
- Every staff member has a **role**. Each role is given **no access**, **view** or **edit** for each **area** (enquiries, learners, fees, sales, courses, cohorts, Hub, Boutique, news, …), stored in `role_access` and checked by `public.has_access(area, level)` in every policy. Administrators always have full access, and there must always be one active administrator.
- Accreditation fields can only be changed by administrators (trigger `guard_accreditation`).
- Public form submissions always arrive as new and unassigned, and are rate-limited per phone number (trigger `guard_enquiry_insert`).
- Every change made through the website or dashboard is written to `activity` (who, what, when, old → new). Staff can add notes; nobody can edit the history.
- Numbers (student `CAD-2026-0001`, receipt `R-2026-00001`) come from `next_number()`, which never skips a number and restarts each year. Certificate codes are random (`CAD-7K3P-9QXM`) and checked publicly through `verify_certificate()` only.

## Changing the database

1. Add a new file in `migrations/` with a later timestamp, for example `20270115000000_add_exams.sql`. Write it so it can run more than once (`create table if not exists`, `add column if not exists`, `create or replace function`, `drop policy if exists` then `create policy`).
2. For a new table: enable row-level security and add policies using `public.has_access('<area>')`; call `select public.attach_standard_triggers('<table>', '<area>', '<label column>');` for `updated_at` and the activity log; add a row to `access_areas` if it is a new area.
3. Raise `schema_version` in that file (`insert into public.app_meta … on conflict … do update`) and `SCHEMA_VERSION` in `src/lib/dashboard/setup-status.ts`. The dashboard then tells administrators when the live database still needs updating.
4. Run `pnpm db:seed-sql` to regenerate `setup.sql`, then `pnpm db:test` (add checks for the new rules to `scripts/db-test.mjs`).
5. For a new dashboard module, add an entry to `src/lib/dashboard/resources.ts` and, if it is a new area, to `AREAS` in `src/lib/access.ts`.

## Testing

`pnpm db:test` creates a throwaway database on a **local** Postgres (`TEST_DATABASE_URL`), applies `tests/stub.sql` and `setup.sql`, and checks what the public site and each role can read and change, plus the automatic rules (numbering, fees and balances, stock, certificates, spam limits, re-running setup). It refuses to run against Supabase.
