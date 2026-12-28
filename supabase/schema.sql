-- ============================================================================
-- MUHAMMAD RAFIF — PERSONAL PORTFOLIO (SUPABASE SCHEMA & RLS POLICIES)
-- Run this SQL inside Supabase Dashboard -> SQL Editor -> New Query.
-- Replace 'mhmmdrafif8689@gmail.com' if you use a different admin email.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper function: checks if the current authenticated user is the owner admin.
-- Note: Disable public signups in Supabase Auth -> Providers -> Email -> Enable Signup = OFF.
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = 'mhmmdrafif8689@gmail.com',
    false
  );
$$;

-- 1. Profile & Website Settings (single row, id = 1)
create table if not exists public.profile_settings (
  id integer primary key default 1 check (id = 1),
  full_name text not null default 'Muhammad Rafif',
  hero_greeting text not null default 'HELLO, I''M',
  tagline text not null default 'Computer Science Student | Technology Enthusiast | Content Creator | Business Enthusiast',
  about_headline text not null default 'Exploring technology, software, and digital ideas.',
  about_body text not null default '',
  interests text[] not null default array[
    'Information Technology',
    'Programming',
    'Software Development',
    'Business and Entrepreneurship',
    'Social Media Content Creation',
    'Digital Technology',
    'Personal Branding'
  ],
  profile_image_url text,
  location text not null default 'Medan, Indonesia',
  contact_email text not null default '',
  music_url text,
  music_title text not null default '',
  intro_subtitle text not null default 'WELCOME TO MY DIGITAL WORLD',
  site_title text not null default 'Muhammad Rafif — Personal Portfolio',
  site_description text not null default 'Personal portfolio of Muhammad Rafif, Computer Science Student at Universitas Negeri Medan.',
  footer_note text not null default 'Muhammad Rafif · Universitas Negeri Medan',
  updated_at timestamptz not null default now()
);

-- 2. Education Timeline
create table if not exists public.educations (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  program text not null,
  period text not null default '',
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Skills (level is nullable so no proficiency is fabricated before admin sets it)
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (
    category in (
      'Programming',
      'Web Development',
      'Technology',
      'Business',
      'Content Creation',
      'Creative Skills'
    )
  ),
  level integer check (level is null or (level >= 0 and level <= 100)),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'Software Development',
  technologies text[] not null default array[]::text[],
  image_url text,
  demo_url text,
  github_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Certificates
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text not null default '',
  issue_date text not null default '',
  description text not null default '',
  file_url text,
  file_type text not null default 'image',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. Social Media Links
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  label text not null default '',
  url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 7. Contact Messages (Public can INSERT, ONLY admin can SELECT/UPDATE/DELETE)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profile_settings enable row level security;
alter table public.educations enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.certificates enable row level security;
alter table public.social_links enable row level security;
alter table public.contact_messages enable row level security;

-- Public read access for portfolio content
drop policy if exists "Public read profile_settings" on public.profile_settings;
create policy "Public read profile_settings" on public.profile_settings for select using (true);

drop policy if exists "Public read educations" on public.educations;
create policy "Public read educations" on public.educations for select using (true);

drop policy if exists "Public read skills" on public.skills;
create policy "Public read skills" on public.skills for select using (true);

drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects" on public.projects for select using (true);

drop policy if exists "Public read certificates" on public.certificates;
create policy "Public read certificates" on public.certificates for select using (true);

drop policy if exists "Public read social_links" on public.social_links;
create policy "Public read social_links" on public.social_links for select using (true);

-- Admin-only write access for portfolio content
drop policy if exists "Admin manage profile_settings" on public.profile_settings;
create policy "Admin manage profile_settings" on public.profile_settings
  for all using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admin manage educations" on public.educations;
create policy "Admin manage educations" on public.educations
  for all using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admin manage skills" on public.skills;
create policy "Admin manage skills" on public.skills
  for all using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects" on public.projects
  for all using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admin manage certificates" on public.certificates;
create policy "Admin manage certificates" on public.certificates
  for all using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admin manage social_links" on public.social_links;
create policy "Admin manage social_links" on public.social_links
  for all using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

-- Contact messages: visitors can submit, ONLY admin can read/update/delete
drop policy if exists "Public insert contact_messages" on public.contact_messages;
create policy "Public insert contact_messages" on public.contact_messages
  for insert with check (
    char_length(trim(name)) between 1 and 120
    and char_length(trim(email)) between 3 and 180
    and char_length(trim(message)) between 1 and 4000
  );

drop policy if exists "Admin read contact_messages" on public.contact_messages;
create policy "Admin read contact_messages" on public.contact_messages
  for select using (public.is_portfolio_admin());

drop policy if exists "Admin update contact_messages" on public.contact_messages;
create policy "Admin update contact_messages" on public.contact_messages
  for update using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admin delete contact_messages" on public.contact_messages;
create policy "Admin delete contact_messages" on public.contact_messages
  for delete using (public.is_portfolio_admin());

-- ============================================================================
-- STORAGE BUCKET (portfolio-media)
-- Stores profile photo, project images, certificates (image/PDF), and owner MP3.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  26214400, -- 25 MB limit
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'audio/mpeg',
    'audio/mp3'
  ]
)
on conflict (id) do nothing;

drop policy if exists "Public read portfolio media" on storage.objects;
create policy "Public read portfolio media" on storage.objects
  for select using (bucket_id = 'portfolio-media');

drop policy if exists "Admin upload portfolio media" on storage.objects;
create policy "Admin upload portfolio media" on storage.objects
  for insert with check (
    bucket_id = 'portfolio-media' and public.is_portfolio_admin()
  );

drop policy if exists "Admin update portfolio media" on storage.objects;
create policy "Admin update portfolio media" on storage.objects
  for update using (
    bucket_id = 'portfolio-media' and public.is_portfolio_admin()
  );

drop policy if exists "Admin delete portfolio media" on storage.objects;
create policy "Admin delete portfolio media" on storage.objects
  for delete using (
    bucket_id = 'portfolio-media' and public.is_portfolio_admin()
  );

-- Seed initial profile row for Muhammad Rafif (no invented projects/certs/skills levels)
insert into public.profile_settings (id, full_name, contact_email, about_body)
values (
  1,
  'Muhammad Rafif',
  '',
  'Saya adalah mahasiswa Program Studi Ilmu Komputer di Universitas Negeri Medan. Ketertarikan saya berfokus pada dunia teknologi informasi, pemrograman, pengembangan perangkat lunak, bisnis dan kewirausahaan, serta pembuatan konten digital dan personal branding.'
)
on conflict (id) do nothing;

insert into public.educations (institution, program, period, description, sort_order)
select
  'Universitas Negeri Medan',
  'Program Studi Ilmu Komputer',
  '',
  'Fokus pada dasar-dasar ilmu komputer, pemrograman, dan pengembangan teknologi digital.',
  0
where not exists (select 1 from public.educations);

-- Explicit SQL privileges (RLS policies still strictly restrict writes to admin only)
grant usage on schema public to anon, authenticated;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

grant select on public.profile_settings, public.educations, public.skills, public.projects, public.certificates, public.social_links to anon, authenticated;
grant insert, update, delete on public.profile_settings, public.educations, public.skills, public.projects, public.certificates, public.social_links to authenticated;

grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;

