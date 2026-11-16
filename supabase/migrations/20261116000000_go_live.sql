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
