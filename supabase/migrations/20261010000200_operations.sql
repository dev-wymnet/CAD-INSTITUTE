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
