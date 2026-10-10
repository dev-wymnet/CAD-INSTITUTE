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
