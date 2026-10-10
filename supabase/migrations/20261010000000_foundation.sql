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
