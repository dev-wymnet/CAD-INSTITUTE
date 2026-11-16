-- CAD Institute of Technology: complete database setup.
-- Paste this whole file into Supabase → SQL Editor → New query, then press Run.
-- It is safe to run again: it updates the structure and security rules, and
-- never duplicates, overwrites or restores content.
-- Generated from supabase/migrations (6 files) by scripts/generate-seed.ts.

-- ==========================================================================
-- 20261010000000_foundation.sql
-- ==========================================================================
-- CAD Institute of Technology: database foundation.
--   helpers, staff roles and permissions, staff profiles, and the activity log.
-- Every file in this folder is safe to run more than once. supabase/setup.sql
-- combines them all (in file-name order) for a one-paste setup.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Today's date in Nigeria (the database clock runs on UTC).
create or replace function public.today()
returns date language sql stable set search_path = public as $$
  select (now() at time zone 'Africa/Lagos')::date;
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Key/value facts about the database itself (e.g. schema_version), so the
-- dashboard can tell an administrator when this setup needs running again.
create table if not exists public.app_meta (
  key text primary key,
  value text not null
);

-- ---------------------------------------------------------------------------
-- Staff roles and permissions
--
-- A role is a named set of permissions. Each dashboard area (enquiries,
-- learners, fees, bootcamps…) is either hidden, view-only or editable for a
-- role. Administrators always have full access and manage the rest of the
-- team, roles, settings and accreditation. Admins can add new roles (e.g.
-- "Finance" or "Front desk") in the dashboard without a developer.
-- ---------------------------------------------------------------------------
create table if not exists public.staff_roles (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  label text not null check (char_length(label) between 2 and 60),
  description text not null default '',
  built_in boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The dashboard's areas. New modules add a row here (in a new migration).
create table if not exists public.access_areas (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  label text not null,
  description text not null default '',
  section text not null default 'Website',
  sort integer not null default 0
);

create table if not exists public.role_access (
  role text not null references public.staff_roles (key) on update cascade on delete cascade,
  area text not null references public.access_areas (key) on update cascade on delete cascade,
  level text not null check (level in ('view', 'edit')),
  primary key (role, area)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'editor' references public.staff_roles (key) on update cascade,
  -- Deactivated staff can't sign in or see anything, but their name stays on
  -- the records and history they touched.
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);

-- True for an active administrator.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active and role = 'admin');
$$;

-- True for any active staff member.
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active);
$$;

-- True when the signed-in staff member may view (or edit) a dashboard area.
create or replace function public.has_access(p_area text, p_level text default 'view')
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active
      and (p.role = 'admin' or exists (
        select 1 from public.role_access ra
        where ra.role = p.role and ra.area = p_area and (ra.level = 'edit' or p_level = 'view')
      ))
  );
$$;

-- The dashboard's areas (app-defined; labels refresh on every run).
insert into public.access_areas (key, label, description, section, sort) values
  ('enquiries', 'Enquiries', 'Website enquiries, applications and registrations; follow-ups and reply templates', 'People', 10),
  ('learners', 'Learners & enrolments', 'Learner records and who is enrolled on which cohort', 'People', 20),
  ('certificates', 'Certificates', 'Issue, print and revoke certificates of completion', 'People', 30),
  ('fees', 'Fees & payments', 'Record fee payments, print receipts and see balances', 'Money', 40),
  ('sales', 'Hub & Boutique sales', 'Record walk-in service and product sales', 'Money', 50),
  ('courses', 'Programmes & bootcamps', 'Course pages, bootcamp tracks and instructors', 'Courses', 60),
  ('cohorts', 'Cohorts & intakes', 'Start dates, schedules, seats and cohort fees', 'Courses', 70),
  ('hub', 'Digital Hub services', 'Walk-in services and their prices', 'Digital Hub & Boutique', 80),
  ('boutique', 'Tech Boutique', 'Products, categories, prices and stock', 'Digital Hub & Boutique', 90),
  ('news', 'News & events', 'News posts, events and announcements', 'Website', 100),
  ('projects', 'Student projects', 'Project stories, photos and videos', 'Website', 110),
  ('testimonials', 'Testimonials', 'Quotes from learners and partners', 'Website', 120),
  ('faqs', 'FAQs', 'Frequently asked questions on the website', 'Website', 130),
  ('media', 'Photos & videos', 'Delete files from the media library (every staff member can upload)', 'Website', 140),
  ('newsletter', 'Newsletter', 'Subscriber list and export', 'Website', 150),
  ('site', 'Contact details & announcement', 'Contact details, social links and the site-wide announcement', 'Website', 160)
on conflict (key) do update
  set label = excluded.label, description = excluded.description, section = excluded.section, sort = excluded.sort;

insert into public.staff_roles (key, label, description, built_in, sort) values
  ('admin', 'Administrator', 'Everything, including the team, roles, settings and accreditation', true, 0),
  ('editor', 'Content editor', 'Programmes, bootcamps, cohorts, instructors, news, projects, testimonials and FAQs', true, 10),
  ('admissions', 'Admissions', 'Enquiries, learners, enrolments, fees and certificates', true, 20),
  ('hub', 'Digital Hub & Boutique', 'Hub services, Tech Boutique products, stock and sales', true, 30)
on conflict (key) do nothing;

-- Starting permissions for the built-in roles, applied once (afterwards the
-- administrator's choices in Roles & permissions are kept).
do $$
begin
  if not exists (select 1 from public.app_meta where key = 'role_defaults_applied') then
    insert into public.role_access (role, area, level) values
      ('editor', 'courses', 'edit'), ('editor', 'cohorts', 'edit'), ('editor', 'news', 'edit'),
      ('editor', 'projects', 'edit'), ('editor', 'testimonials', 'edit'), ('editor', 'faqs', 'edit'),
      ('editor', 'media', 'edit'), ('editor', 'newsletter', 'view'),
      ('admissions', 'enquiries', 'edit'), ('admissions', 'learners', 'edit'), ('admissions', 'certificates', 'edit'),
      ('admissions', 'fees', 'edit'), ('admissions', 'cohorts', 'edit'), ('admissions', 'courses', 'view'),
      ('admissions', 'newsletter', 'view'),
      ('hub', 'hub', 'edit'), ('hub', 'boutique', 'edit'), ('hub', 'sales', 'edit'), ('hub', 'media', 'edit')
    on conflict do nothing;
    insert into public.app_meta (key, value) values ('role_defaults_applied', now()::text);
  end if;
end $$;

-- There must always be an active administrator (otherwise nobody could
-- manage the team). Blocks demoting, deactivating or deleting the last one.
create or replace function public.guard_last_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.profiles)
     and not exists (select 1 from public.profiles where role = 'admin' and active) then
    raise exception 'Keep at least one active administrator' using errcode = 'P0001';
  end if;
  return null;
end $$;

drop trigger if exists guard_last_admin on public.profiles;
create trigger guard_last_admin after update or delete on public.profiles
  for each statement execute function public.guard_last_admin();

-- Staff may edit their own name, but only an administrator changes roles,
-- emails or whether an account is active.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.active := old.active;
    new.email := old.email;
  end if;
  return new;
end $$;

drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Built-in roles can't be deleted or renamed (custom roles can).
create or replace function public.guard_staff_roles()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' and old.built_in then
    raise exception 'Built-in roles can''t be deleted' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and old.built_in and new.key <> old.key then
    raise exception 'Built-in roles can''t be renamed' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists guard_staff_roles on public.staff_roles;
create trigger guard_staff_roles before update or delete on public.staff_roles
  for each row execute function public.guard_staff_roles();

-- ---------------------------------------------------------------------------
-- Activity log: every change made in the dashboard (who, what, when), plus
-- notes staff add to a record (e.g. "Called, will visit on Monday").
-- ---------------------------------------------------------------------------
create table if not exists public.activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text,
  area text not null,
  entity text not null,
  entity_id text not null,
  entity_label text,
  action text not null check (action in ('create', 'update', 'delete', 'note')),
  changes jsonb,
  note text check (note is null or char_length(note) between 1 and 4000)
);
create index if not exists activity_entity_idx on public.activity (entity, entity_id, at desc);
create index if not exists activity_at_idx on public.activity (at desc);
create index if not exists activity_actor_idx on public.activity (actor_id);

-- Long text in the change history is shortened.
create or replace function public.activity_value(v jsonb)
returns jsonb language sql immutable set search_path = public as $$
  select case when jsonb_typeof(v) = 'string' and char_length(v #>> '{}') > 160
              then to_jsonb(left(v #>> '{}', 160) || '…')
              else v end;
$$;

-- Trigger arguments: area, label, id column. The label is a column name, a
-- fixed "=Label", or "@function" (a function that builds it from the row).
create or replace function public.log_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_area text := tg_argv[0];
  v_label_key text := tg_argv[1];
  v_id_key text := coalesce(tg_argv[2], 'id');
  v_row jsonb;
  v_old jsonb;
  v_changes jsonb;
  v_key text;
  v_action text;
  v_label text;
  v_actor uuid;
  v_actor_name text;
begin
  -- Only changes made through the website or dashboard (API requests carry
  -- JWT claims) are logged; setup scripts and migrations are not.
  if coalesce(current_setting('request.jwt.claims', true), '') = '' then
    return null;
  end if;

  if tg_op = 'DELETE' then
    v_row := to_jsonb(old);
    v_action := 'delete';
  elsif tg_op = 'INSERT' then
    v_row := to_jsonb(new);
    v_action := 'create';
  else
    v_row := to_jsonb(new);
    v_old := to_jsonb(old);
    v_action := 'update';
    v_changes := '{}'::jsonb;
    for v_key in select jsonb_object_keys(v_row) loop
      continue when v_key in ('updated_at', 'created_at');
      if v_row -> v_key is distinct from v_old -> v_key then
        v_changes := v_changes || jsonb_build_object(
          v_key, jsonb_build_array(public.activity_value(v_old -> v_key), public.activity_value(v_row -> v_key)));
      end if;
    end loop;
    if v_changes = '{}'::jsonb then
      return null;
    end if;
  end if;

  if left(v_label_key, 1) = '=' then
    v_label := substr(v_label_key, 2);
  elsif left(v_label_key, 1) = '@' then
    execute format('select public.%I($1)', substr(v_label_key, 2)) into v_label using v_row;
  else
    v_label := v_row ->> v_label_key;
  end if;

  select p.id, coalesce(nullif(p.full_name, ''), p.email) into v_actor, v_actor_name
  from public.profiles p where p.id = auth.uid();
  if v_actor is null then
    v_actor_name := case when auth.uid() is null and tg_table_name in ('enquiries', 'newsletter_subscribers')
                         then 'Website form' else 'System' end;
  end if;

  insert into public.activity (actor_id, actor_name, area, entity, entity_id, entity_label, action, changes)
  values (v_actor, v_actor_name, v_area, tg_table_name, coalesce(v_row ->> v_id_key, ''), left(v_label, 200), v_action, v_changes);
  return null;
end $$;

-- Notes added in the dashboard get the author's name filled in.
create or replace function public.activity_note_author()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.action = 'note' then
    new.actor_id := auth.uid();
    select coalesce(nullif(full_name, ''), email) into new.actor_name from public.profiles where id = auth.uid();
    new.at := now();
  end if;
  return new;
end $$;

drop trigger if exists activity_note_author on public.activity;
create trigger activity_note_author before insert on public.activity
  for each row execute function public.activity_note_author();

-- Adds the standard triggers to a table: updated_at upkeep and the activity
-- log. Used by the files that follow; call it for any table you add later.
create or replace function public.attach_standard_triggers(p_table text, p_area text, p_label text, p_id text default 'id')
returns void language plpgsql set search_path = public as $$
begin
  execute format('drop trigger if exists touch_updated_at on public.%I', p_table);
  execute format('create trigger touch_updated_at before update on public.%I
                  for each row execute function public.touch_updated_at()', p_table);
  execute format('drop trigger if exists log_activity on public.%I', p_table);
  execute format('create trigger log_activity after insert or update or delete on public.%I
                  for each row execute function public.log_activity(%L, %L, %L)', p_table, p_area, p_label, p_id);
end $$;

select public.attach_standard_triggers('staff_roles', 'team', 'label', 'key');
select public.attach_standard_triggers('profiles', 'team', 'email');

drop trigger if exists log_activity on public.role_access;
create trigger log_activity after insert or update or delete on public.role_access
  for each row execute function public.log_activity('team', 'area', 'role');

-- ==========================================================================
-- 20261010000100_website.sql
-- ==========================================================================
-- CAD Institute of Technology: website content edited in the dashboard.
--   courses (programmes, bootcamp tracks, bootcamps, instructors, cohorts),
--   Digital Hub services, Tech Boutique, news, projects, testimonials, FAQs and
--   site settings. Rows with published = false stay off the public site.

-- ---------------------------------------------------------------------------
-- Courses
-- ---------------------------------------------------------------------------
create table if not exists public.bootcamp_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  short_title text not null,
  summary text not null default '',
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.programmes (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  short_title text not null,
  summary text not null,
  overview text,
  approach text,
  image text,
  second_image text,
  highlights text[] not null default '{}',
  topics text[] not null default '{}',
  bootcamp_track text references public.bootcamp_categories (slug) on update cascade on delete set null,
  duration text,
  admission_requirements text,
  assessment text,
  certification text,
  -- Accreditation (brief §4). Only administrators may change these; see the
  -- guard trigger below. The public wording is decided in src/lib/accreditation.ts.
  accreditation_status text not null default 'none'
    check (accreditation_status in ('none', 'proposed', 'in_progress', 'approved')),
  management_authorized boolean not null default false,
  evidence_on_file boolean not null default false,
  evidence_path text,
  proposed_qualification_focus text,
  approved_title text,
  nsq_level text,
  awarding_body text,
  quality_assurance_body text,
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists programmes_track_idx on public.programmes (bootcamp_track);

create table if not exists public.instructors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text,
  bio text,
  photo text,
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A bootcamp's dates, seats and any cohort-specific fee live in cohorts.
create table if not exists public.bootcamps (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null references public.bootcamp_categories (slug) on update cascade,
  title text not null,
  summary text not null,
  audience text,
  outcomes text[] not null default '{}',
  duration text,
  format text check (format in ('physical', 'online', 'hybrid')),
  instructor_id uuid references public.instructors (id) on delete set null,
  -- Standard fee; a cohort can override it.
  fee_naira integer check (fee_naira >= 0),
  featured boolean not null default false,
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bootcamps_category_idx on public.bootcamps (category);
create index if not exists bootcamps_instructor_idx on public.bootcamps (instructor_id);

-- A scheduled run of a bootcamp, or an intake of a programme. The website
-- shows the next published, upcoming cohort on the course page.
create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  bootcamp text references public.bootcamps (slug) on update cascade,
  programme text references public.programmes (slug) on update cascade,
  start_date date,
  end_date date,
  schedule text,
  format text check (format in ('physical', 'online', 'hybrid')),
  instructor_id uuid references public.instructors (id) on delete set null,
  capacity integer check (capacity > 0),
  -- Leave empty to use the bootcamp's standard fee.
  fee_naira integer check (fee_naira >= 0),
  status text not null default 'open'
    check (status in ('planned', 'open', 'running', 'completed', 'cancelled')),
  published boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cohorts_one_course check (num_nonnulls(bootcamp, programme) = 1),
  constraint cohorts_dates check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists cohorts_bootcamp_idx on public.cohorts (bootcamp);
create index if not exists cohorts_programme_idx on public.cohorts (programme);
create index if not exists cohorts_instructor_idx on public.cohorts (instructor_id);
create index if not exists cohorts_start_idx on public.cohorts (start_date);

-- ---------------------------------------------------------------------------
-- Digital Hub and Tech Boutique
-- ---------------------------------------------------------------------------
create table if not exists public.hub_services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  service_group text not null default 'support'
    check (service_group in ('connect', 'print', 'documents', 'online', 'career', 'support')),
  description text,
  price_naira integer check (price_naira >= 0),
  price_note text,
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  image text,
  supports text references public.programmes (slug) on update cascade on delete set null,
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists product_categories_supports_idx on public.product_categories (supports);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null references public.product_categories (slug) on update cascade,
  description text,
  image text,
  price_naira integer check (price_naira >= 0),
  in_stock boolean not null default true,
  -- Optional stock count. When it is set, "in stock" follows it and recorded
  -- sales count it down; when empty, "in stock" is switched by hand.
  stock_qty integer,
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category);

create or replace function public.products_stock()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.stock_qty is not null then
    new.in_stock := new.stock_qty > 0;
  end if;
  return new;
end $$;

drop trigger if exists products_stock on public.products;
create trigger products_stock before insert or update on public.products
  for each row execute function public.products_stock();

-- ---------------------------------------------------------------------------
-- News, projects, testimonials, FAQs
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null default 'news' check (kind in ('news', 'event', 'announcement')),
  title text not null,
  excerpt text,
  body text,
  image text,
  event_date date,
  event_location text,
  published boolean not null default false,
  -- The date shown on the post; set automatically the first time it is published.
  published_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_published_on_idx on public.posts (published_on desc);

create or replace function public.posts_published_on()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.published and new.published_on is null then
    new.published_on := public.today();
  end if;
  return new;
end $$;

drop trigger if exists posts_published_on on public.posts;
create trigger posts_published_on before insert or update on public.posts
  for each row execute function public.posts_published_on();

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  category text not null default 'robots'
    check (category in ('robots', 'smart-home', 'iot', 'telecom', 'embedded')),
  summary text,
  learners text,
  problem text,
  design text,
  build text,
  test text,
  result text,
  image text,
  gallery text[] not null default '{}',
  video_url text,
  sort integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  quote text not null,
  photo text,
  sort integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Frequently asked questions; the topic decides which pages show them.
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('programmes', 'bootcamps', 'corporate', 'admissions', 'hub')),
  question text not null check (char_length(question) between 3 and 300),
  answer text not null check (char_length(answer) between 1 and 3000),
  sort integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists faqs_topic_idx on public.faqs (topic, sort);

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------

-- Public: contact details, social links and the site-wide announcement.
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  phone text,
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{8,15}$'),
  email text,
  address text,
  hours text,
  map_url text,
  facebook text,
  instagram text,
  x text,
  linkedin text,
  youtube text,
  tiktok text,
  announcement_on boolean not null default false,
  announcement_text text check (announcement_text is null or char_length(announcement_text) <= 160),
  announcement_link text,
  announcement_until date,
  updated_at timestamptz not null default now()
);

-- Staff only: what receipts and certificates print.
create table if not exists public.office_settings (
  id integer primary key default 1 check (id = 1),
  payment_details text,
  receipt_note text,
  certificate_signatory text,
  certificate_signatory_title text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Accreditation guard (brief §4): a compliance matter, so only administrators
-- can change it. Editors can still edit every other programme field.
-- ---------------------------------------------------------------------------
create or replace function public.guard_accreditation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.accreditation_status <> 'none' or new.management_authorized or new.evidence_on_file
       or new.evidence_path is not null or new.proposed_qualification_focus is not null
       or new.approved_title is not null or new.nsq_level is not null
       or new.awarding_body is not null or new.quality_assurance_body is not null then
      raise exception 'Only an administrator can set accreditation details' using errcode = '42501';
    end if;
  elsif (new.accreditation_status, new.management_authorized, new.evidence_on_file, new.evidence_path,
         new.proposed_qualification_focus, new.approved_title, new.nsq_level, new.awarding_body,
         new.quality_assurance_body)
        is distinct from
        (old.accreditation_status, old.management_authorized, old.evidence_on_file, old.evidence_path,
         old.proposed_qualification_focus, old.approved_title, old.nsq_level, old.awarding_body,
         old.quality_assurance_body) then
    raise exception 'Only an administrator can change accreditation details' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists guard_accreditation on public.programmes;
create trigger guard_accreditation before insert or update on public.programmes
  for each row execute function public.guard_accreditation();

-- ---------------------------------------------------------------------------
-- updated_at upkeep and the activity log
-- ---------------------------------------------------------------------------
select public.attach_standard_triggers('bootcamp_categories', 'courses', 'title', 'slug');
select public.attach_standard_triggers('programmes', 'courses', 'title', 'slug');
select public.attach_standard_triggers('instructors', 'courses', 'name');
select public.attach_standard_triggers('bootcamps', 'courses', 'title', 'slug');
select public.attach_standard_triggers('cohorts', 'cohorts', 'name');
select public.attach_standard_triggers('hub_services', 'hub', 'title');
select public.attach_standard_triggers('product_categories', 'boutique', 'title', 'slug');
select public.attach_standard_triggers('products', 'boutique', 'name');
select public.attach_standard_triggers('posts', 'news', 'title');
select public.attach_standard_triggers('projects', 'projects', 'title');
select public.attach_standard_triggers('testimonials', 'testimonials', 'name');
select public.attach_standard_triggers('faqs', 'faqs', 'question');
select public.attach_standard_triggers('site_settings', 'site', '=Website settings');
select public.attach_standard_triggers('office_settings', 'site', '=Receipt & certificate settings');

-- ==========================================================================
-- 20261010000200_operations.sql
-- ==========================================================================
-- CAD Institute of Technology: day-to-day operations.
--   enquiries from the website, newsletter sign-ups, learners, enrolments,
--   fee payments, Hub & Boutique sales, certificates, tasks and reply templates.

-- ---------------------------------------------------------------------------
-- Enquiries (every public form lands here) and newsletter sign-ups
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  type text not null
    check (type in ('nsq_programme', 'bootcamp', 'corporate', 'digital_hub', 'career_support', 'general')),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  email text check (email is null or char_length(email) <= 200),
  message text check (message is null or char_length(message) <= 2000),
  details jsonb not null default '{}' check (octet_length(details::text) <= 6000),
  source text check (source is null or char_length(source) <= 40),
  consent boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'in_progress', 'enrolled', 'closed')),
  -- Who is handling it, and when to get back to them.
  assigned_to uuid references public.profiles (id) on delete set null,
  follow_up_on date,
  updated_at timestamptz not null default now()
);
create index if not exists enquiries_created_idx on public.enquiries (created_at desc);
create index if not exists enquiries_status_idx on public.enquiries (status);
create index if not exists enquiries_assigned_idx on public.enquiries (assigned_to);
create index if not exists enquiries_follow_up_idx on public.enquiries (follow_up_on) where follow_up_on is not null;

-- One form for a phone number however it was typed: "0803 123 4567",
-- "+234 803 123 4567" and "2348031234567" are the same number.
create or replace function public.phone_key(p text)
returns text language sql immutable set search_path = public as $$
  select case when d like '234%' and char_length(d) = 13 then '0' || substr(d, 4) else d end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) x;
$$;

-- Public submissions always arrive as new and unassigned, and a phone number
-- (or a flood of submissions) can't fill the inbox (brief §16 spam protection).
create or replace function public.guard_enquiry_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public.phone_key(new.phone);
begin
  if public.is_staff() then
    return new;
  end if;
  new.status := 'new';
  new.assigned_to := null;
  new.follow_up_on := null;
  new.created_at := now();
  if (select count(*) from public.enquiries
      where created_at > now() - interval '1 hour' and public.phone_key(phone) = v_phone) >= 5
     or (select count(*) from public.enquiries where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too_many_enquiries' using errcode = 'P0001', hint = 'rate_limited';
  end if;
  return new;
end $$;

drop trigger if exists guard_enquiry_insert on public.enquiries;
create trigger guard_enquiry_insert before insert on public.enquiries
  for each row execute function public.guard_enquiry_insert();

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) <= 200),
  source text check (source is null or char_length(source) <= 40),
  created_at timestamptz not null default now()
);
create unique index if not exists newsletter_email_key on public.newsletter_subscribers (lower(email));

create or replace function public.guard_newsletter_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then
    new.created_at := now();
    if (select count(*) from public.newsletter_subscribers where created_at > now() - interval '1 minute') >= 20 then
      raise exception 'too_many_signups' using errcode = 'P0001', hint = 'rate_limited';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_newsletter_insert on public.newsletter_subscribers;
create trigger guard_newsletter_insert before insert on public.newsletter_subscribers
  for each row execute function public.guard_newsletter_insert();

-- ---------------------------------------------------------------------------
-- Gap-free numbering (student numbers, receipts). Unlike a sequence, the
-- counter rolls back with a failed save, so no number is ever skipped. Each
-- key is per year, e.g. "receipt:2027" restarts at R-2027-00001.
-- ---------------------------------------------------------------------------
create table if not exists public.counters (
  key text primary key,
  value bigint not null default 0
);

create or replace function public.next_number(p_key text)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v bigint;
begin
  insert into public.counters as c (key, value) values (p_key, 1)
  on conflict (key) do update set value = c.value + 1
  returning c.value into v;
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- Learners and enrolments
-- ---------------------------------------------------------------------------
create table if not exists public.learners (
  id uuid primary key default gen_random_uuid(),
  -- e.g. CAD-2026-0001, given automatically
  student_no text unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text check (phone is null or char_length(phone) <= 30),
  email text check (email is null or char_length(email) <= 200),
  gender text check (gender in ('female', 'male')),
  date_of_birth date,
  address text,
  education text,
  next_of_kin text,
  notes text,
  -- The website enquiry this learner came from, if any.
  enquiry_id uuid references public.enquiries (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists learners_enquiry_idx on public.learners (enquiry_id);

create or replace function public.learners_student_no()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.student_no is null or btrim(new.student_no) = '' then
    new.student_no := 'CAD-' || to_char(public.today(), 'YYYY') || '-'
      || lpad(public.next_number('student:' || to_char(public.today(), 'YYYY'))::text, 4, '0');
  end if;
  return new;
end $$;

drop trigger if exists learners_student_no on public.learners;
create trigger learners_student_no before insert on public.learners
  for each row execute function public.learners_student_no();

create table if not exists public.enrolments (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learners (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'in_training', 'completed', 'withdrawn')),
  -- The fee agreed with this learner (starts as the cohort or bootcamp fee).
  fee_naira integer check (fee_naira >= 0),
  enrolled_on date not null default public.today(),
  completed_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (learner_id, cohort_id)
);
create index if not exists enrolments_cohort_idx on public.enrolments (cohort_id);

create or replace function public.enrolments_defaults()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.fee_naira is null then
    select coalesce(c.fee_naira, b.fee_naira) into new.fee_naira
    from public.cohorts c left join public.bootcamps b on b.slug = c.bootcamp
    where c.id = new.cohort_id;
  end if;
  if new.status = 'completed' and new.completed_on is null then
    new.completed_on := public.today();
  elsif new.status <> 'completed' then
    new.completed_on := null;
  end if;
  return new;
end $$;

drop trigger if exists enrolments_defaults on public.enrolments;
create trigger enrolments_defaults before insert or update on public.enrolments
  for each row execute function public.enrolments_defaults();

-- Enrolling a learner who came from a website enquiry marks the enquiry won.
create or replace function public.enrolments_close_enquiry()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.enquiries q set status = 'enrolled'
  from public.learners l
  where l.id = new.learner_id and q.id = l.enquiry_id and q.status <> 'enrolled';
  return null;
end $$;

drop trigger if exists enrolments_close_enquiry on public.enrolments;
create trigger enrolments_close_enquiry after insert on public.enrolments
  for each row execute function public.enrolments_close_enquiry();

-- "Learner name · Course" for the activity log.
create or replace function public.enrolment_label(r jsonb)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select l.full_name || ' · ' || coalesce(b.title, p.title, c.name)
     from public.learners l, public.cohorts c
     left join public.bootcamps b on b.slug = c.bootcamp
     left join public.programmes p on p.slug = c.programme
     where l.id = (r ->> 'learner_id')::uuid and c.id = (r ->> 'cohort_id')::uuid),
    'Enrolment');
$$;

-- Seats a cohort has filled (confirmed, training or completed). Readable by
-- the public site as cohorts.seats_taken, without exposing who enrolled.
create or replace function public.seats_taken(c public.cohorts)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from public.enrolments e
  where e.cohort_id = c.id and e.status in ('confirmed', 'in_training', 'completed');
$$;

-- ---------------------------------------------------------------------------
-- Fee payments (receipt numbers are given automatically)
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique,
  enrolment_id uuid not null references public.enrolments (id),
  amount_naira integer not null check (amount_naira > 0),
  method text not null default 'transfer' check (method in ('cash', 'transfer', 'pos', 'online', 'other')),
  paid_on date not null default public.today(),
  reference text,
  note text,
  recorded_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_enrolment_idx on public.payments (enrolment_id);
create index if not exists payments_paid_on_idx on public.payments (paid_on desc);
create index if not exists payments_recorded_by_idx on public.payments (recorded_by);

create or replace function public.payments_receipt_no()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.receipt_no is null or btrim(new.receipt_no) = '' then
    new.receipt_no := 'R-' || to_char(public.today(), 'YYYY') || '-'
      || lpad(public.next_number('receipt:' || to_char(public.today(), 'YYYY'))::text, 5, '0');
  end if;
  return new;
end $$;

drop trigger if exists payments_receipt_no on public.payments;
create trigger payments_receipt_no before insert on public.payments
  for each row execute function public.payments_receipt_no();

-- ---------------------------------------------------------------------------
-- Digital Hub & Boutique sales (walk-in services and products)
-- ---------------------------------------------------------------------------
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  sold_on date not null default public.today(),
  item text not null check (char_length(item) between 1 and 160),
  product_id uuid references public.products (id) on delete set null,
  service_id uuid references public.hub_services (id) on delete set null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price_naira integer not null check (unit_price_naira >= 0),
  total_naira bigint generated always as (quantity::bigint * unit_price_naira) stored,
  method text not null default 'cash' check (method in ('cash', 'transfer', 'pos', 'online', 'other')),
  customer text,
  note text,
  recorded_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sales_one_item check (num_nonnulls(product_id, service_id) <= 1)
);
create index if not exists sales_sold_on_idx on public.sales (sold_on desc);
create index if not exists sales_product_idx on public.sales (product_id);
create index if not exists sales_service_idx on public.sales (service_id);
create index if not exists sales_recorded_by_idx on public.sales (recorded_by);

-- Choosing a product or service fills in the item name and price.
create or replace function public.sales_defaults()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.product_id is not null then
    select coalesce(nullif(btrim(new.item), ''), p.name), coalesce(new.unit_price_naira, p.price_naira)
      into new.item, new.unit_price_naira
    from public.products p where p.id = new.product_id;
  elsif new.service_id is not null then
    select coalesce(nullif(btrim(new.item), ''), s.title), coalesce(new.unit_price_naira, s.price_naira)
      into new.item, new.unit_price_naira
    from public.hub_services s where s.id = new.service_id;
  end if;
  return new;
end $$;

drop trigger if exists sales_defaults on public.sales;
create trigger sales_defaults before insert or update on public.sales
  for each row execute function public.sales_defaults();

-- A product sale counts down that product's stock (when stock is counted).
-- Stock may go below zero: the sale happened, so the count needs checking.
create or replace function public.sales_stock()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and old.product_id is not null then
    update public.products set stock_qty = stock_qty + old.quantity
    where id = old.product_id and stock_qty is not null;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.product_id is not null then
    update public.products set stock_qty = stock_qty - new.quantity
    where id = new.product_id and stock_qty is not null;
  end if;
  return null;
end $$;

drop trigger if exists sales_stock on public.sales;
create trigger sales_stock after insert or update of product_id, quantity or delete on public.sales
  for each row execute function public.sales_stock();

-- ---------------------------------------------------------------------------
-- Certificates of completion
--
-- CAD certificates of completion only: never NSQ wording (an NSQ certificate
-- comes from the awarding body). Each has a random code that employers can
-- check on the public /verify page. The name and course are copied in when
-- the certificate is issued (and refilled if cleared), so it stays exactly as
-- printed even if the learner record or course is renamed later.
-- ---------------------------------------------------------------------------
create or replace function public.certificate_code()
returns text language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  picks constant int[] := array[0, 1, 2, 3, 4, 5, 9, 10];  -- skip the fixed UUID version/variant bytes
  code text := '';
  i int;
begin
  foreach i in array picks loop
    code := code || substr(alphabet, 1 + (get_byte(bytes, i) % 32), 1);
  end loop;
  return 'CAD-' || substr(code, 1, 4) || '-' || substr(code, 5, 4);
end $$;

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default public.certificate_code(),
  enrolment_id uuid not null unique references public.enrolments (id),
  learner_name text not null,
  course_title text not null,
  cohort_name text,
  issued_on date not null default public.today(),
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  revoked_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.certificates_issue()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_status text;
begin
  if tg_op = 'INSERT' or new.enrolment_id is distinct from old.enrolment_id then
    select e.status into v_status from public.enrolments e where e.id = new.enrolment_id;
    if v_status is distinct from 'completed' then
      raise exception 'Mark the enrolment as completed before issuing a certificate' using errcode = 'P0001';
    end if;
  end if;
  select coalesce(nullif(btrim(new.learner_name), ''), l.full_name),
         coalesce(nullif(btrim(new.course_title), ''), b.title, p.title),
         coalesce(nullif(btrim(new.cohort_name), ''), c.name)
    into new.learner_name, new.course_title, new.cohort_name
  from public.enrolments e
  join public.learners l on l.id = e.learner_id
  join public.cohorts c on c.id = e.cohort_id
  left join public.bootcamps b on b.slug = c.bootcamp
  left join public.programmes p on p.slug = c.programme
  where e.id = new.enrolment_id;
  return new;
end $$;

drop trigger if exists certificates_issue on public.certificates;
create trigger certificates_issue before insert or update on public.certificates
  for each row execute function public.certificates_issue();

-- Public certificate check: one certificate by its code, nothing else.
create or replace function public.verify_certificate(p_code text)
returns table (code text, learner_name text, course_title text, cohort_name text, issued_on date, status text)
language sql stable security definer set search_path = public as $$
  select c.code, c.learner_name, c.course_title, c.cohort_name, c.issued_on, c.status
  from public.certificates c
  where c.code = upper(btrim(p_code))
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Tasks (a shared to-do list for the team) and reply templates
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 200),
  details text,
  assigned_to uuid references public.profiles (id) on delete set null,
  due_on date,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  -- Optional dashboard page this task is about, e.g. /dashboard/enquiries/…
  link text check (link is null or link ~ '^/dashboard(/|$)'),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_assigned_idx on public.tasks (assigned_to, status);
create index if not exists tasks_created_by_idx on public.tasks (created_by);

create or replace function public.tasks_completed_at()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'done' and new.completed_at is null then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end $$;

drop trigger if exists tasks_completed_at on public.tasks;
create trigger tasks_completed_at before insert or update on public.tasks
  for each row execute function public.tasks_completed_at();

-- Ready-made WhatsApp/email replies with placeholders such as {first_name}.
create table if not exists public.reply_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 80),
  body text not null check (char_length(body) between 1 and 2000),
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Summaries used by the dashboard lists (row-level security still applies:
-- security_invoker makes each view run with the reader's permissions).
-- ---------------------------------------------------------------------------
drop view if exists public.task_summary;
drop view if exists public.certificate_summary;
drop view if exists public.learner_summary;
drop view if exists public.payment_summary;
drop view if exists public.enrolment_summary;
drop view if exists public.cohort_summary;

create view public.cohort_summary with (security_invoker = true) as
select c.*,
       coalesce(b.title, p.title) as course_title,
       case when c.bootcamp is not null then 'bootcamp' else 'programme' end as course_kind,
       coalesce(c.fee_naira, b.fee_naira) as effective_fee_naira,
       (select count(*) from public.enrolments e where e.cohort_id = c.id and e.status <> 'withdrawn')::integer as enrolled,
       public.seats_taken(c) as seats_taken
from public.cohorts c
left join public.bootcamps b on b.slug = c.bootcamp
left join public.programmes p on p.slug = c.programme;

create view public.enrolment_summary with (security_invoker = true) as
select e.*,
       l.full_name as learner_name,
       l.student_no,
       l.phone as learner_phone,
       c.name as cohort_name,
       c.start_date,
       coalesce(b.title, p.title) as course_title,
       coalesce(pay.paid, 0)::bigint as paid_naira,
       case when e.fee_naira is null then null else e.fee_naira - coalesce(pay.paid, 0) end::bigint as balance_naira
from public.enrolments e
left join public.learners l on l.id = e.learner_id
left join public.cohorts c on c.id = e.cohort_id
left join public.bootcamps b on b.slug = c.bootcamp
left join public.programmes p on p.slug = c.programme
left join lateral (select sum(amount_naira) as paid from public.payments where enrolment_id = e.id) pay on true;

create view public.payment_summary with (security_invoker = true) as
select pay.*,
       es.learner_id,
       es.learner_name,
       es.student_no,
       es.course_title,
       es.cohort_name,
       coalesce(nullif(pr.full_name, ''), pr.email) as recorded_by_name
from public.payments pay
left join public.enrolment_summary es on es.id = pay.enrolment_id
left join public.profiles pr on pr.id = pay.recorded_by;

create view public.learner_summary with (security_invoker = true) as
select l.*,
       coalesce(agg.enrolments, 0)::integer as enrolments,
       agg.courses,
       coalesce(agg.balance, 0)::bigint as balance_naira
from public.learners l
left join lateral (
  select count(*) as enrolments,
         string_agg(es.course_title, ', ' order by es.enrolled_on) as courses,
         sum(greatest(coalesce(es.balance_naira, 0), 0)) filter (where es.status <> 'withdrawn') as balance
  from public.enrolment_summary es where es.learner_id = l.id
) agg on true;

create view public.certificate_summary with (security_invoker = true) as
select cert.*,
       e.learner_id,
       l.student_no
from public.certificates cert
left join public.enrolments e on e.id = cert.enrolment_id
left join public.learners l on l.id = e.learner_id;

create view public.task_summary with (security_invoker = true) as
select t.*,
       coalesce(nullif(a.full_name, ''), a.email) as assigned_name,
       coalesce(nullif(c.full_name, ''), c.email) as created_name
from public.tasks t
left join public.profiles a on a.id = t.assigned_to
left join public.profiles c on c.id = t.created_by;

-- Other enquiries and learners with the same phone number, however it was
-- typed. Runs with the reader's permissions (security invoker), so it only
-- returns what they could see anyway.
create or replace function public.phone_matches(p_phone text)
returns table (kind text, id uuid, label text, at timestamptz, status text)
language sql stable security invoker set search_path = public as $$
  select 'enquiry', e.id, e.full_name, e.created_at, e.status
  from public.enquiries e
  where public.phone_key(e.phone) = public.phone_key(p_phone) and public.phone_key(p_phone) <> ''
  union all
  select 'learner', l.id, l.full_name || coalesce(' · ' || l.student_no, ''), l.created_at, null
  from public.learners l
  where public.phone_key(l.phone) = public.phone_key(p_phone) and public.phone_key(p_phone) <> ''
  order by 4 desc
  limit 20;
$$;

-- ---------------------------------------------------------------------------
-- updated_at upkeep and the activity log
-- ---------------------------------------------------------------------------
select public.attach_standard_triggers('enquiries', 'enquiries', 'full_name');
select public.attach_standard_triggers('learners', 'learners', 'full_name');
select public.attach_standard_triggers('enrolments', 'learners', '@enrolment_label');
select public.attach_standard_triggers('payments', 'fees', 'receipt_no');
select public.attach_standard_triggers('sales', 'sales', 'item');
select public.attach_standard_triggers('certificates', 'certificates', 'learner_name');
select public.attach_standard_triggers('tasks', 'tasks', 'title');
select public.attach_standard_triggers('reply_templates', 'enquiries', 'title');

-- ==========================================================================
-- 20261010000300_security.sql
-- ==========================================================================
-- CAD Institute of Technology: who can read and change what.
--   Row-level security on every table, API grants and file storage.
--   The public website uses the publishable (anon) key: it can read published
--   content and submit forms, nothing else. Staff permissions come from
--   public.has_access(area, level) (see 20261010000000_foundation.sql).

-- Start clean so renamed or removed policies don't linger.
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Website content: the public sees published rows; staff with access to the
-- area see everything and (with edit access) change it.
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('bootcamp_categories', 'courses'), ('programmes', 'courses'), ('instructors', 'courses'),
      ('bootcamps', 'courses'), ('cohorts', 'cohorts'), ('hub_services', 'hub'),
      ('product_categories', 'boutique'), ('products', 'boutique'), ('posts', 'news'),
      ('projects', 'projects'), ('testimonials', 'testimonials'), ('faqs', 'faqs')) as t (tbl, area)
  loop
    execute format('alter table public.%I enable row level security', r.tbl);
    execute format('create policy %I on public.%I for select
                    using (published or (select public.has_access(%L)))', r.tbl || ': read', r.tbl, r.area);
    execute format('create policy %I on public.%I for insert to authenticated
                    with check ((select public.has_access(%L, ''edit'')))', r.tbl || ': add', r.tbl, r.area);
    execute format('create policy %I on public.%I for update to authenticated
                    using ((select public.has_access(%L, ''edit'')))
                    with check ((select public.has_access(%L, ''edit'')))', r.tbl || ': change', r.tbl, r.area, r.area);
    execute format('create policy %I on public.%I for delete to authenticated
                    using ((select public.has_access(%L, ''edit'')))', r.tbl || ': delete', r.tbl, r.area);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
alter table public.site_settings enable row level security;
create policy "site_settings: public read" on public.site_settings for select using (true);
create policy "site_settings: add" on public.site_settings for insert to authenticated
  with check ((select public.has_access('site', 'edit')));
create policy "site_settings: change" on public.site_settings for update to authenticated
  using ((select public.has_access('site', 'edit'))) with check ((select public.has_access('site', 'edit')));

alter table public.office_settings enable row level security;
create policy "office_settings: staff read" on public.office_settings for select to authenticated
  using ((select public.is_staff()));
create policy "office_settings: admin add" on public.office_settings for insert to authenticated
  with check ((select public.is_admin()));
create policy "office_settings: admin change" on public.office_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.app_meta enable row level security;
create policy "app_meta: read" on public.app_meta for select using (true);

-- ---------------------------------------------------------------------------
-- Staff, roles and the activity log
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
-- Colleagues' names are visible to staff (to assign enquiries and tasks).
create policy "profiles: staff read" on public.profiles for select to authenticated
  using (id = auth.uid() or (select public.is_staff()));
create policy "profiles: admin add" on public.profiles for insert to authenticated
  with check ((select public.is_admin()));
create policy "profiles: own name or admin" on public.profiles for update to authenticated
  using (id = auth.uid() or (select public.is_admin()))
  with check (id = auth.uid() or (select public.is_admin()));
create policy "profiles: admin delete" on public.profiles for delete to authenticated
  using ((select public.is_admin()));

alter table public.staff_roles enable row level security;
create policy "staff_roles: staff read" on public.staff_roles for select to authenticated
  using ((select public.is_staff()));
create policy "staff_roles: admin add" on public.staff_roles for insert to authenticated
  with check ((select public.is_admin()));
create policy "staff_roles: admin change" on public.staff_roles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "staff_roles: admin delete" on public.staff_roles for delete to authenticated
  using ((select public.is_admin()));

alter table public.access_areas enable row level security;
create policy "access_areas: staff read" on public.access_areas for select to authenticated
  using ((select public.is_staff()));

alter table public.role_access enable row level security;
create policy "role_access: staff read" on public.role_access for select to authenticated
  using ((select public.is_staff()));
create policy "role_access: admin add" on public.role_access for insert to authenticated
  with check ((select public.is_admin()));
create policy "role_access: admin change" on public.role_access for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "role_access: admin delete" on public.role_access for delete to authenticated
  using ((select public.is_admin()));

alter table public.activity enable row level security;
-- History is visible to whoever can see that area; tasks to every staff member.
create policy "activity: read" on public.activity for select to authenticated
  using ((select public.is_admin()) or public.has_access(area)
         or (area = 'tasks' and (select public.is_staff())));
-- Staff add notes (never edit the change history).
create policy "activity: add note" on public.activity for insert to authenticated
  with check (action = 'note' and (public.has_access(area) or (area = 'tasks' and (select public.is_staff()))));
create policy "activity: delete own note" on public.activity for delete to authenticated
  using (action = 'note' and (actor_id = auth.uid() or (select public.is_admin())));

-- ---------------------------------------------------------------------------
-- Enquiries and newsletter: anyone may submit; staff with access handle them.
-- ---------------------------------------------------------------------------
alter table public.enquiries enable row level security;
create policy "enquiries: website submit" on public.enquiries for insert to anon, authenticated
  with check (consent);
create policy "enquiries: staff add" on public.enquiries for insert to authenticated
  with check ((select public.has_access('enquiries', 'edit')));
create policy "enquiries: read" on public.enquiries for select to authenticated
  using ((select public.has_access('enquiries')));
create policy "enquiries: change" on public.enquiries for update to authenticated
  using ((select public.has_access('enquiries', 'edit'))) with check ((select public.has_access('enquiries', 'edit')));
create policy "enquiries: delete" on public.enquiries for delete to authenticated
  using ((select public.has_access('enquiries', 'edit')));

alter table public.newsletter_subscribers enable row level security;
create policy "newsletter: website subscribe" on public.newsletter_subscribers for insert to anon, authenticated
  with check (true);
create policy "newsletter: read" on public.newsletter_subscribers for select to authenticated
  using ((select public.has_access('newsletter')));
create policy "newsletter: delete" on public.newsletter_subscribers for delete to authenticated
  using ((select public.has_access('newsletter', 'edit')));

alter table public.reply_templates enable row level security;
create policy "reply_templates: read" on public.reply_templates for select to authenticated
  using ((select public.has_access('enquiries')) or (select public.has_access('learners')));
create policy "reply_templates: add" on public.reply_templates for insert to authenticated
  with check ((select public.has_access('enquiries', 'edit')));
create policy "reply_templates: change" on public.reply_templates for update to authenticated
  using ((select public.has_access('enquiries', 'edit'))) with check ((select public.has_access('enquiries', 'edit')));
create policy "reply_templates: delete" on public.reply_templates for delete to authenticated
  using ((select public.has_access('enquiries', 'edit')));

-- ---------------------------------------------------------------------------
-- Learners, enrolments, certificates, payments and sales
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('learners', 'learners'), ('enrolments', 'learners'), ('sales', 'sales')) as t (tbl, area) loop
    execute format('alter table public.%I enable row level security', r.tbl);
    execute format('create policy %I on public.%I for select to authenticated
                    using ((select public.has_access(%L)))', r.tbl || ': read', r.tbl, r.area);
    execute format('create policy %I on public.%I for insert to authenticated
                    with check ((select public.has_access(%L, ''edit'')))', r.tbl || ': add', r.tbl, r.area);
    execute format('create policy %I on public.%I for update to authenticated
                    using ((select public.has_access(%L, ''edit'')))
                    with check ((select public.has_access(%L, ''edit'')))', r.tbl || ': change', r.tbl, r.area, r.area);
    execute format('create policy %I on public.%I for delete to authenticated
                    using ((select public.has_access(%L, ''edit'')))', r.tbl || ': delete', r.tbl, r.area);
  end loop;
end $$;

alter table public.certificates enable row level security;
create policy "certificates: read" on public.certificates for select to authenticated
  using ((select public.has_access('certificates')) or (select public.has_access('learners')));
create policy "certificates: add" on public.certificates for insert to authenticated
  with check ((select public.has_access('certificates', 'edit')));
create policy "certificates: change" on public.certificates for update to authenticated
  using ((select public.has_access('certificates', 'edit'))) with check ((select public.has_access('certificates', 'edit')));
create policy "certificates: delete" on public.certificates for delete to authenticated
  using ((select public.has_access('certificates', 'edit')));

-- Money already received: only an administrator can delete a payment.
alter table public.payments enable row level security;
create policy "payments: read" on public.payments for select to authenticated
  using ((select public.has_access('fees')));
create policy "payments: add" on public.payments for insert to authenticated
  with check ((select public.has_access('fees', 'edit')));
create policy "payments: change" on public.payments for update to authenticated
  using ((select public.has_access('fees', 'edit'))) with check ((select public.has_access('fees', 'edit')));
create policy "payments: admin delete" on public.payments for delete to authenticated
  using ((select public.is_admin()));

-- Numbering counters are only touched by public.next_number().
alter table public.counters enable row level security;

-- Tasks: a shared list. Anyone on the team can add and see them; the person
-- who created or was given a task (or an administrator) changes it.
alter table public.tasks enable row level security;
create policy "tasks: staff read" on public.tasks for select to authenticated
  using ((select public.is_staff()));
create policy "tasks: staff add" on public.tasks for insert to authenticated
  with check ((select public.is_staff()) and created_by = auth.uid());
create policy "tasks: owner change" on public.tasks for update to authenticated
  using ((select public.is_staff()) and (created_by = auth.uid() or assigned_to = auth.uid() or (select public.is_admin())))
  with check ((select public.is_staff()));
create policy "tasks: owner delete" on public.tasks for delete to authenticated
  using (created_by = auth.uid() or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- API grants. Row-level security above decides which rows each person sees.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

revoke all on all tables in schema public from anon;
grant select on public.bootcamp_categories, public.programmes, public.instructors, public.bootcamps,
  public.cohorts, public.hub_services, public.product_categories, public.products, public.posts,
  public.projects, public.testimonials, public.faqs, public.site_settings, public.app_meta to anon;
grant insert on public.enquiries, public.newsletter_subscribers to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Functions: the website (anon) needs only these; staff need the rest.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.has_access(text, text), public.is_admin(), public.is_staff(), public.today(),
  public.seats_taken(public.cohorts), public.verify_certificate(text) to anon;
grant execute on all functions in schema public to authenticated, service_role;
revoke execute on function public.attach_standard_triggers(text, text, text, text) from authenticated;

-- ---------------------------------------------------------------------------
-- File storage: public media (photos, videos) and private accreditation
-- evidence. Every staff member can upload media; deleting files needs the
-- "Photos & videos" permission; only administrators touch evidence.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 52428800,
   array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/webm', 'application/pdf']),
  ('evidence', 'evidence', false, 20971520,
   array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media: public read" on storage.objects;
drop policy if exists "media: staff read" on storage.objects;
drop policy if exists "media: staff upload" on storage.objects;
drop policy if exists "media: staff update" on storage.objects;
drop policy if exists "media: staff delete" on storage.objects;
drop policy if exists "evidence: admin all" on storage.objects;

-- Files in the public bucket are served by URL; listing them is staff-only.
create policy "media: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_staff()));
create policy "media: staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_staff()));
create policy "media: staff update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.has_access('media', 'edit')));
create policy "media: staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.has_access('media', 'edit')));
create policy "evidence: admin all" on storage.objects for all to authenticated
  using (bucket_id = 'evidence' and (select public.is_admin()))
  with check (bucket_id = 'evidence' and (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Single settings rows, and the schema version the dashboard expects.
-- ---------------------------------------------------------------------------
insert into public.site_settings (id) values (1) on conflict (id) do nothing;
insert into public.office_settings (id) values (1) on conflict (id) do nothing;
insert into public.app_meta (key, value) values ('schema_version', '2')
on conflict (key) do update set value = excluded.value;

-- ==========================================================================
-- 20261010000900_seed.sql
-- ==========================================================================
-- CAD Institute of Technology: starting content (generated by scripts/generate-seed.ts).
-- Runs once. Afterwards the dashboard is the only place content changes, so
-- running setup.sql again never overwrites or restores anything.

do $seed$
begin
  if not exists (select 1 from public.app_meta where key = 'content_seeded') then
    insert into public.bootcamp_categories (slug, title, short_title, summary, sort) values
      ('ai-automation', 'Artificial Intelligence & Automation', 'AI & Automation', 'Practical AI for work and business: generative AI, prompting, automation and AI agents.', 0),
      ('robotics-electronics', 'Robotics & Electronics', 'Robotics', 'Build, wire and program robots and electronic systems with microcontrollers and sensors.', 1),
      ('iot-smart-technology', 'IoT & Smart Technology', 'IoT & Smart Tech', 'Connected devices, smart homes, smart security and complete IoT projects.', 2),
      ('telecom-network', 'Telecommunications & Network Technology', 'Telecom & Networks', 'Cabling, networking, routers, telecom installation and fibre optics fundamentals.', 3),
      ('digital-business', 'Digital & Business Technology', 'Digital & Business', 'Excel, Power BI, digital marketing, content, websites, e-commerce and digital enterprise.', 4)
    on conflict do nothing;

    insert into public.programmes (slug, title, short_title, summary, overview, approach, image, second_image, highlights, topics, bootcamp_track, accreditation_status, management_authorized, evidence_on_file, proposed_qualification_focus, sort) values
      ('smart-infrastructure-iot', 'Smart Infrastructure & IoT Technology', 'Smart Infrastructure & IoT', 'Install, connect, configure and troubleshoot smart devices, sensors, controllers and home-automation systems for homes and buildings.', 'This programme develops the practical skills to plan, install, connect and maintain smart devices and home-automation systems. Learners work with sensors, actuators and controllers in the lab, then configure and troubleshoot complete systems for homes and buildings, with safe working practice throughout.', 'Every topic is taught on real equipment. Learners wire and test devices, connect them into working systems and document what they build, so the skills carry straight into installation and support work.', '/images/placeholder/smart-home-app.jpg', '/images/placeholder/security-camera-indoor.jpg', array['Sensors & actuators', 'Controllers', 'Home automation']::text[], array['Smart and connected devices', 'Sensors and actuators', 'Controllers and microcontrollers', 'IoT systems', 'Home automation systems', 'System connectivity', 'Installation and testing', 'Configuration and troubleshooting', 'Smart-building applications', 'Safe working practices']::text[], 'iot-smart-technology', 'proposed', false, false, 'Home Automation / IoT – NSQ Level 3', 0),
      ('telecommunications-networks', 'Telecommunications & Network Infrastructure', 'Telecoms & Network Infrastructure', 'Install, configure, test and maintain telecommunications equipment and the network infrastructure that connects it, with practical field skills.', 'Learners build the hands-on skills to install, configure, test and maintain telecommunications equipment and the network infrastructure that connects it. The programme combines equipment knowledge with field practice in testing, fault-finding, documentation and workplace safety.', 'Practical sessions mirror field work: installing and configuring equipment, taking measurements, tracing faults and recording results the way a technician would on site.', '/images/placeholder/rack-technician.jpg', '/images/placeholder/fibre-patch-panel.jpg', array['Installation', 'Testing & measurement', 'Maintenance']::text[], array['Telecommunications equipment', 'Installation procedures', 'Equipment configuration', 'Connectivity and related infrastructure', 'Testing and measurement', 'Fault identification', 'Troubleshooting', 'Equipment maintenance', 'Technical documentation', 'Practical field skills and workplace safety']::text[], 'telecom-network', 'proposed', false, false, 'Telecommunications Equipment Installation & Maintenance – NSQ Level 3', 1),
      ('robotics-embedded-systems', 'Robotics & Embedded Systems', 'Robotics & Embedded Systems', 'Build, program and integrate robotic systems, from microcontrollers and sensors to working automated machines and practical projects.', 'A practical route into robotics and embedded systems. Learners program microcontrollers, work with sensors and actuators, assemble robotic systems and integrate them into automated solutions, finishing with tested, working projects.', 'Learning is project-led: each stage adds a new capability to a robot or embedded device, and every learner tests and troubleshoots their own build before presenting the final project.', '/images/placeholder/robot-competition.jpg', '/images/placeholder/breadboard-jumpers.jpg', array['Microcontrollers', 'Automation', 'System integration']::text[], array['Robotics fundamentals', 'Microcontrollers', 'Sensors', 'Actuators', 'Embedded systems', 'Basic programming', 'Robotic system assembly', 'Automation', 'System integration', 'Testing and troubleshooting', 'Practical robotics projects']::text[], 'robotics-electronics', 'none', false, false, null, 2)
    on conflict do nothing;

    insert into public.bootcamps (slug, category, title, summary, featured, sort) values
      ('practical-generative-ai', 'ai-automation', 'Practical Generative AI', 'Use generative AI tools to write, research, design and analyse with confidence.', true, 0),
      ('ai-for-business-and-productivity', 'ai-automation', 'AI for Business & Productivity', 'Apply AI to everyday business tasks: documents, reports, customer service and planning.', false, 1),
      ('prompt-engineering', 'ai-automation', 'Prompt Engineering', 'Write clear, structured prompts that get reliable results from AI models.', false, 2),
      ('ai-workflow-automation', 'ai-automation', 'AI Workflow Automation', 'Connect apps and AI to automate repetitive tasks and business workflows.', true, 3),
      ('ai-agents-agentic-ai', 'ai-automation', 'AI Agents / Agentic AI', 'Understand and build AI agents that plan, use tools and complete multi-step tasks.', true, 4),
      ('ai-for-entrepreneurs', 'ai-automation', 'AI for Entrepreneurs', 'Use AI to research markets, create content and run a leaner business.', false, 5),
      ('introduction-to-robotics', 'robotics-electronics', 'Introduction to Robotics', 'How robots sense, decide and move, with hands-on builds from day one.', true, 6),
      ('arduino-programming', 'robotics-electronics', 'Arduino Programming', 'Program Arduino boards to read sensors, drive outputs and control devices.', true, 7),
      ('robotics-for-beginners', 'robotics-electronics', 'Robotics for Beginners', 'A first, friendly route into building and programming simple robots.', false, 8),
      ('sensors-and-microcontrollers', 'robotics-electronics', 'Sensors & Microcontrollers', 'Wire, read and calibrate common sensors with microcontroller boards.', false, 9),
      ('embedded-systems-fundamentals', 'robotics-electronics', 'Embedded Systems Fundamentals', 'The hardware and software basics behind devices that run on embedded code.', false, 10),
      ('build-your-first-robot', 'robotics-electronics', 'Build Your First Robot', 'Assemble, wire, program and test a working robot of your own.', true, 11),
      ('introduction-to-iot', 'iot-smart-technology', 'Introduction to IoT', 'How connected devices collect data, communicate and get controlled remotely.', true, 12),
      ('smart-home-technology', 'iot-smart-technology', 'Smart Home Technology', 'Smart lighting, switches, sensors and hubs: how they work and how to set them up.', true, 13),
      ('smart-security-systems', 'iot-smart-technology', 'Smart Security Systems', 'Install and configure smart cameras, alarms, access control and monitoring.', false, 14),
      ('home-automation-fundamentals', 'iot-smart-technology', 'Home Automation Fundamentals', 'Plan, connect and automate devices around the home and office.', false, 15),
      ('iot-project-bootcamp', 'iot-smart-technology', 'IoT Project Bootcamp', 'Design and build a complete IoT project, from sensor to dashboard.', true, 16),
      ('introduction-to-telecommunications', 'telecom-network', 'Introduction to Telecommunications', 'How voice and data networks work, from equipment to the end user.', false, 17),
      ('structured-network-cabling', 'telecom-network', 'Structured Network Cabling', 'Plan, terminate, label and test copper network cabling to standard.', true, 18),
      ('basic-networking', 'telecom-network', 'Basic Networking', 'IP addressing, switching, Wi-Fi and the essentials of small networks.', false, 19),
      ('router-and-network-configuration', 'telecom-network', 'Router & Network Configuration', 'Configure routers, switches and wireless access points step by step.', true, 20),
      ('telecom-installation-fundamentals', 'telecom-network', 'Telecom Installation Fundamentals', 'Safe installation practice for telecom equipment and related infrastructure.', false, 21),
      ('fibre-optics-fundamentals', 'telecom-network', 'Fibre Optics Fundamentals', 'Fibre types, connectors, splicing concepts and testing basics.', true, 22),
      ('microsoft-excel-for-business', 'digital-business', 'Microsoft Excel for Business', 'Formulas, tables, charts and reports for everyday business data.', true, 23),
      ('power-bi-fundamentals', 'digital-business', 'Power BI Fundamentals', 'Turn spreadsheets into interactive dashboards and reports.', true, 24),
      ('digital-marketing', 'digital-business', 'Digital Marketing', 'Plan campaigns across search, social, email and content.', false, 25),
      ('social-media-for-business', 'digital-business', 'Social Media for Business', 'Grow and manage a business presence across social platforms.', false, 26),
      ('canva-and-digital-content-creation', 'digital-business', 'Canva & Digital Content Creation', 'Design graphics, flyers, presentations and short-form content.', false, 27),
      ('website-development-fundamentals', 'digital-business', 'Website Development Fundamentals', 'HTML, CSS and the basics of building and publishing a website.', true, 28),
      ('wordpress-website-development', 'digital-business', 'WordPress Website Development', 'Build and manage a professional website with WordPress.', false, 29),
      ('e-commerce-setup', 'digital-business', 'E-commerce Setup', 'Set up an online store, payments and product listings.', false, 30),
      ('computer-productivity-skills', 'digital-business', 'Computer Productivity Skills', 'Confident everyday computing: files, email, documents and online tools.', false, 31),
      ('digital-entrepreneurship', 'digital-business', 'Digital Entrepreneurship', 'Start and grow a business using digital tools and online channels.', false, 32)
    on conflict do nothing;

    insert into public.hub_services (title, service_group, sort) values
      ('High-speed internet & workstation use', 'connect', 0),
      ('Printing & photocopying', 'print', 1),
      ('Scanning', 'print', 2),
      ('Document typing & formatting', 'documents', 3),
      ('Lamination', 'documents', 4),
      ('Online applications & registrations', 'online', 5),
      ('CV / résumé preparation', 'career', 6),
      ('Passport photographs', 'career', 7),
      ('Document uploads', 'online', 8),
      ('Email & digital assistance', 'support', 9),
      ('Computer-related support', 'support', 10),
      ('Business document services', 'documents', 11)
    on conflict do nothing;

    insert into public.product_categories (slug, title, image, supports, sort) values
      ('computer-phone-accessories', 'Computer & phone accessories', '/images/placeholder/phone-accessories.jpg', null, 0),
      ('chargers-cables', 'Chargers & cables', '/images/placeholder/usb-cable.jpg', null, 1),
      ('storage', 'Flash drives & memory cards', '/images/placeholder/flash-drive.jpg', null, 2),
      ('keyboards-mice', 'Keyboards & mouse devices', '/images/placeholder/keyboard-mouse.jpg', null, 3),
      ('headsets-power-banks', 'Headsets & power banks', '/images/placeholder/headphones.jpg', null, 4),
      ('networking-accessories', 'Networking accessories', '/images/placeholder/router-white.jpg', 'telecommunications-networks', 5),
      ('smart-devices', 'Selected smart devices', '/images/placeholder/smart-devices-flatlay.jpg', 'smart-infrastructure-iot', 6),
      ('robotics-kits', 'Robotics kits', '/images/placeholder/robot-kits.jpg', 'robotics-embedded-systems', 7),
      ('microcontroller-kits', 'Arduino / microcontroller kits', '/images/placeholder/arduino-components-blue.jpg', 'robotics-embedded-systems', 8),
      ('iot-sensors', 'IoT devices & sensors', '/images/placeholder/sensors.jpg', 'smart-infrastructure-iot', 9),
      ('edtech-kits', 'Educational technology kits', '/images/placeholder/girl-building-kit.jpg', null, 10)
    on conflict do nothing;

    insert into public.faqs (topic, question, answer, sort) values
      ('programmes', 'What is the difference between the ND and the professional certificates?', 'The National Diploma (ND) in Computer Science is a diploma programme offered through our partner institution. The professional certificates in Cybersecurity and Artificial Intelligence are separate, additional certificates available through our partner institution in Canada. Our admissions team will confirm the awarding institution for each qualification.', 0),
      ('programmes', 'Who are the programmes for?', 'School leavers, career changers and working professionals who want a recognised foundation in computer science, practical skills in artificial intelligence and cybersecurity, or hands-on training in smart infrastructure, telecommunications or robotics.', 1),
      ('programmes', 'What qualification will I receive?', 'Qualification and certification details for each programme are published on its page once confirmed by CAD Institute management. Ask our admissions team for the latest position.', 2),
      ('programmes', 'How long are the programmes and when do they start?', 'Durations and intake dates will be announced on each programme page. Send an enquiry and we will let you know as soon as the next intake is confirmed.', 3),
      ('programmes', 'Do I need experience before I start?', 'Entry requirements are being finalised. Many learners start with no prior technical experience, and our team can advise on the best starting point for you.', 4),
      ('programmes', 'Is the training practical?', 'Yes. Alongside the theory, learners build applications, work on AI projects, complete cybersecurity exercises and use real equipment in the lab, with projects that follow a Problem, Design, Build, Test and Final Project structure.', 5),
      ('bootcamps', 'Are bootcamps NSQ qualifications?', 'No. CAD Tech Bootcamps are short, practical courses run by CAD Institute and are not NSQ qualifications. Our team confirms certificate details for each bootcamp when you register.', 6),
      ('bootcamps', 'How much does a bootcamp cost?', 'Fees are published on each bootcamp page as cohorts are scheduled. Register your interest and we will send the fee and dates for your course.', 7),
      ('bootcamps', 'Can I learn online?', 'Bootcamps can run in person, online or hybrid. The format for each cohort is shown on the bootcamp page once it is confirmed.', 8),
      ('bootcamps', 'Do I need my own laptop or kit?', 'Requirements depend on the course. Where kits or components are needed, they will be listed, and selected items are available from the CAD Tech Boutique.', 9),
      ('bootcamps', 'Can my company book a private bootcamp?', 'Yes. Any bootcamp can be adapted for a team through our corporate and institutional training service.', 10),
      ('corporate', 'Which organisations do you train?', 'Government ministries and agencies, SMEs, NGOs, schools, private companies and professional organisations.', 11),
      ('corporate', 'Can training take place at our premises?', 'Yes. Training can be delivered at CAD Institute, at your premises or online, depending on the topic and equipment needed.', 12),
      ('corporate', 'Can you customise the content?', 'Every corporate programme starts with your goals. We tailor topics, depth, schedule and examples to your team and sector.', 13),
      ('corporate', 'How do we get a proposal?', 'Send the request form with your organisation''s details and training needs, and our team will follow up to scope a proposal.', 14),
      ('admissions', 'How do I apply for a skills programme?', 'Complete the online application with your details, the programme you are interested in and your preferred schedule and intake. Our admissions team will contact you with next steps.', 15),
      ('admissions', 'Is there an application fee?', 'Any fees will be confirmed by our admissions team before you enrol. There is no charge to send an enquiry or application through this website.', 16),
      ('admissions', 'What happens after I apply?', 'We review your application, contact you by phone, WhatsApp or email, answer your questions and confirm the next available intake.', 17),
      ('admissions', 'Can I visit before I apply?', 'Yes. You are welcome to visit the institute and the CAD Digital Hub. Contact us to arrange a convenient time.', 18),
      ('hub', 'Do I need to be a student to use the Digital Hub?', 'No. The CAD Digital Hub & Tech Boutique is open to everyone for walk-in digital services and technology products.', 19),
      ('hub', 'How much do services cost?', 'Service prices are displayed at the Hub and can be confirmed on WhatsApp before you visit.', 20),
      ('hub', 'Can I order products in advance?', 'Yes. Send an enquiry on WhatsApp with the product you need and we will confirm availability and price.', 21),
      ('hub', 'Do you stock kits for CAD courses?', 'Selected robotics kits, microcontroller kits, sensors and networking accessories are stocked to support CAD training.', 22)
    on conflict do nothing;

    insert into public.reply_templates (title, body, sort) values
      ('Thank you for your enquiry', 'Hello {first_name}, thank you for contacting CAD Institute of Technology about {interest}. I''m {staff_name} from the admissions team. When is a good time for a quick call to answer your questions?', 0),
      ('Next cohort details', 'Hello {first_name}, here are the details for {interest}: the next cohort starts on [date] and the fee is [amount]. Reply here to reserve your seat, or visit us at the institute.

{staff_name}, CAD Institute of Technology', 1),
      ('Fee balance reminder', 'Hello {first_name}, this is a friendly reminder that a balance of {balance} remains on your {course} fees. You can pay by transfer or at the institute. Thank you!

{staff_name}, CAD Institute of Technology', 2)
    on conflict do nothing;

    insert into public.app_meta (key, value) values ('content_seeded', now()::text);
  end if;
end $seed$;

-- ==========================================================================
-- 20261116000000_go_live.sql
-- ==========================================================================
-- CAD Institute of Technology: go-live update (management's review brief).
--   * Qualification types: the National Diploma (ND) in Computer Science and
--     the additional professional certificates (Cybersecurity, Artificial
--     Intelligence) through the partner institution in Canada, kept distinct
--     from the skills programmes.
--   * ND accreditation wording: proposed here, shown only after management
--     authorises it. Professional certificates can never carry NBTE wording.
--   * Programme facts for the FAQs: delivery format and fees.
--   * Instructors: qualifications and areas of expertise.
--   * Student projects: software, AI and cybersecurity categories.
--   * Settings: the Student Login (learning portal) link and facility photos.
-- Safe to run again: structure is added only when missing, and the starting
-- content below is added once only.

-- ---------------------------------------------------------------------------
-- Programmes
-- ---------------------------------------------------------------------------
alter table public.programmes
  add column if not exists qualification_type text not null default 'skills',
  add column if not exists accreditation_wording text,
  add column if not exists delivery_format text,
  add column if not exists fees text;

alter table public.programmes drop constraint if exists programmes_qualification_type_check;
alter table public.programmes add constraint programmes_qualification_type_check
  check (qualification_type in ('skills', 'nd', 'professional_certificate'));

-- Brief §2: the professional certificates must never be described as
-- NBTE-accredited, whoever edits them.
alter table public.programmes drop constraint if exists programmes_certificate_not_nbte;
alter table public.programmes add constraint programmes_certificate_not_nbte
  check (
    qualification_type <> 'professional_certificate'
    or (coalesce(accreditation_wording, '') !~* 'nbte'
        and coalesce(approved_title, '') !~* 'nbte'
        and coalesce(awarding_body, '') !~* 'nbte'
        and coalesce(quality_assurance_body, '') !~* 'nbte')
  );

-- The accreditation wording joins the fields only administrators may change.
create or replace function public.guard_accreditation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.accreditation_status <> 'none' or new.management_authorized or new.evidence_on_file
       or new.evidence_path is not null or new.proposed_qualification_focus is not null
       or new.approved_title is not null or new.nsq_level is not null
       or new.awarding_body is not null or new.quality_assurance_body is not null
       or new.accreditation_wording is not null then
      raise exception 'Only an administrator can set accreditation details' using errcode = '42501';
    end if;
  elsif (new.accreditation_status, new.management_authorized, new.evidence_on_file, new.evidence_path,
         new.proposed_qualification_focus, new.approved_title, new.nsq_level, new.awarding_body,
         new.quality_assurance_body, new.accreditation_wording)
        is distinct from
        (old.accreditation_status, old.management_authorized, old.evidence_on_file, old.evidence_path,
         old.proposed_qualification_focus, old.approved_title, old.nsq_level, old.awarding_body,
         old.quality_assurance_body, old.accreditation_wording) then
    raise exception 'Only an administrator can change accreditation details' using errcode = '42501';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Instructors (brief §7)
-- ---------------------------------------------------------------------------
alter table public.instructors
  add column if not exists qualifications text,
  add column if not exists expertise text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- Student projects (brief §5)
-- ---------------------------------------------------------------------------
alter table public.projects drop constraint if exists projects_category_check;
alter table public.projects add constraint projects_category_check
  check (category in ('robots', 'smart-home', 'iot', 'telecom', 'embedded', 'software', 'ai', 'cybersecurity'));

-- ---------------------------------------------------------------------------
-- Settings (brief §8 and §12)
-- ---------------------------------------------------------------------------
alter table public.site_settings
  add column if not exists portal_url text,
  add column if not exists facility_photos text[] not null default '{}';

alter table public.site_settings drop constraint if exists site_settings_portal_url_check;
alter table public.site_settings add constraint site_settings_portal_url_check
  check (portal_url is null or portal_url ~ '^https://\S+$');

-- ---------------------------------------------------------------------------
-- Starting content for the new qualifications (added once). The ND's NBTE
-- wording is only a proposal: it stays hidden until an administrator ticks
-- "Management has authorised publishing this wording".
-- ---------------------------------------------------------------------------
do $golive$
begin
  if not exists (select 1 from public.app_meta where key = 'content_go_live') then
    insert into public.programmes
      (slug, title, short_title, summary, overview, approach, image, second_image, highlights, topics,
       qualification_type, accreditation_wording, management_authorized, sort)
    values
      ('nd-computer-science',
       'National Diploma (ND) in Computer Science',
       'ND Computer Science',
       'A National Diploma in Computer Science offered through our partner institution, building a strong foundation in programming, application development, databases, networks and computer systems.',
       'The National Diploma (ND) in Computer Science gives learners a recognised academic foundation in computing. Learners study how computer systems, software and networks work, then put that knowledge into practice in the lab by writing programs, building applications and working with databases and networks.',
       'Lectures are paired with practical lab sessions. Learners write and test code, build working applications and complete a supervised project, so they finish with both the qualification and evidence of what they can do.',
       '/images/placeholder/code-monitors.jpg',
       '/images/placeholder/student-laptop.jpg',
       array['Programming', 'Application development', 'Networks & systems']::text[],
       array['Introduction to computing', 'Programming fundamentals', 'Object-oriented programming', 'Web and application development',
             'Database design and management', 'Computer hardware and maintenance', 'Operating systems',
             'Networking and data communication', 'Systems analysis and design', 'Supervised project']::text[],
       'nd',
       'NBTE-accredited through our partner institution',
       false,
       0),
      ('professional-certificate-cybersecurity',
       'Professional Certificate in Cybersecurity',
       'Cybersecurity Certificate',
       'An additional professional certificate in cybersecurity, available through our partner institution in Canada, with hands-on exercises in protecting systems, networks and data.',
       'This professional certificate builds practical cybersecurity skills alongside or after the ND. Learners study common threats and how organisations defend against them, then practise securing systems and networks in guided exercises.',
       'Every topic ends in a practical exercise: configuring systems securely, spotting weaknesses and responding to simulated incidents, always within safe, ethical lab conditions.',
       '/images/placeholder/smart-lock-app.jpg',
       '/images/placeholder/rack-cabling.jpg',
       array['Security fundamentals', 'Network defence', 'Hands-on exercises']::text[],
       array['Cybersecurity fundamentals', 'Threats, vulnerabilities and risk', 'Network security', 'System hardening',
             'Identity and access management', 'Security monitoring', 'Incident response',
             'Ethical and legal practice', 'Practical security exercises']::text[],
       'professional_certificate',
       null,
       false,
       0),
      ('professional-certificate-artificial-intelligence',
       'Professional Certificate in Artificial Intelligence',
       'AI Certificate',
       'An additional professional certificate in artificial intelligence, available through our partner institution in Canada, with practical AI projects using data and modern AI tools.',
       'This professional certificate introduces the ideas behind artificial intelligence and how it is used today. Learners work with data, explore machine learning and use modern AI tools to build small, practical AI projects.',
       'Learning is project-led: learners prepare data, try out models and AI tools, and finish with a working AI project they can demonstrate and explain.',
       '/images/placeholder/ai-chip.jpg',
       '/images/placeholder/code-laptop.jpg',
       array['AI foundations', 'Data & machine learning', 'AI projects']::text[],
       array['Foundations of artificial intelligence', 'Python for AI', 'Working with data', 'Machine learning basics',
             'Generative AI tools', 'Prompt design', 'Building simple AI applications', 'Responsible and ethical AI',
             'Practical AI project']::text[],
       'professional_certificate',
       null,
       false,
       0)
    on conflict (slug) do nothing;

    -- Brief §1: make the difference between the ND and the certificates clear.
    insert into public.faqs (topic, question, answer, sort)
    select 'programmes',
           'What is the difference between the ND and the professional certificates?',
           'The National Diploma (ND) in Computer Science is a diploma programme offered through our partner institution. The professional certificates in Cybersecurity and Artificial Intelligence are separate, additional certificates available through our partner institution in Canada. Our admissions team will confirm the awarding institution for each qualification.',
           0
    where not exists (
      select 1 from public.faqs where question = 'What is the difference between the ND and the professional certificates?'
    );

    insert into public.app_meta (key, value) values ('content_go_live', now()::text);
  end if;
end $golive$;

-- ---------------------------------------------------------------------------
-- The schema version this code expects (src/lib/dashboard/setup-status.ts).
-- ---------------------------------------------------------------------------
insert into public.app_meta (key, value) values ('schema_version', '3')
on conflict (key) do update set value = excluded.value;
