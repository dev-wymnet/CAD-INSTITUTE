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
