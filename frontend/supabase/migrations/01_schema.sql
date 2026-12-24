-- =====================================================================
-- Mwanga Comforts — Supabase schema (member section first)
-- Run in: Supabase Dashboard > SQL Editor > New query > paste > Run
-- Safe to run once on a fresh project.
-- =====================================================================

-- ---------- Enums ----------
create type public.user_role      as enum ('member', 'agent', 'admin');
create type public.member_status  as enum ('active', 'pending', 'suspended', 'lapsed');
create type public.plan_type      as enum ('afya', 'farewell', 'hybrid', 'masomo');
create type public.relationship   as enum ('spouse', 'child', 'parent', 'sibling', 'other');
create type public.contrib_status as enum ('paid', 'due', 'overdue');
create type public.payment_method as enum ('mpesa', 'bank', 'cash');
create type public.payment_status as enum ('confirmed', 'pending', 'failed');
create type public.claim_type     as enum ('afya', 'farewell');
create type public.claim_status   as enum ('submitted', 'under_review', 'approved', 'rejected', 'paid');
create type public.doc_type       as enum ('id_copy', 'registration_form', 'claim_document', 'other');
create type public.notif_type     as enum ('payment', 'claim', 'system', 'reminder');
create type public.request_status as enum ('pending', 'approved', 'rejected');

-- ---------- Sequences ----------
create sequence public.member_number_seq start 1;
create sequence public.claim_number_seq  start 1;

-- ---------- profiles (one per auth user) ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  phone       text not null default '',
  role        public.user_role not null default 'member',
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- plans ----------
create table public.plans (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  type              public.plan_type not null,
  description       text not null default '',
  max_compensation  numeric(12,2) not null default 0,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now()
);

create table public.plan_grades (
  id              uuid primary key default gen_random_uuid(),
  plan_id         uuid not null references public.plans(id) on delete cascade,
  grade           text not null,
  label           text not null,
  monthly_amount  numeric(12,2) not null,
  unique (plan_id, grade)
);

-- ---------- members ----------
create table public.members (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid unique references public.profiles(id) on delete set null,
  member_number           text unique not null
                            default ('MC-' || lpad(nextval('public.member_number_seq')::text, 5, '0')),
  full_name               text not null,
  email                   text not null default '',
  phone                   text not null default '',
  id_number               text not null default '',
  date_of_birth           date,
  gender                  text check (gender in ('Male', 'Female')),
  marital_status          text not null default 'Single',
  village_or_town         text not null default '',
  plan_id                 uuid references public.plans(id),
  grade                   text,
  status                  public.member_status not null default 'pending',
  registered_by_agent_id  uuid references public.profiles(id),
  joined_date             date not null default current_date,
  balance                 numeric(12,2) not null default 0,   -- total CONFIRMED payments (kept by trigger)
  created_at              timestamptz not null default now()
);
create index on public.members (user_id);
create index on public.members (registered_by_agent_id);

-- ---------- family members ----------
create table public.family_members (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid not null references public.members(id) on delete cascade,
  full_name      text not null,
  relationship   public.relationship not null,
  date_of_birth  date not null,
  id_number      text,
  mobile_number  text,
  created_at     timestamptz not null default now()
);
create index on public.family_members (member_id);

-- ---------- contributions ----------
create table public.contributions (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members(id) on delete cascade,
  amount     numeric(12,2) not null,
  period     text not null,                 -- e.g. 'Oct 2026'
  due_date   date not null,
  paid_date  date,
  status     public.contrib_status not null default 'due',
  unique (member_id, period)
);
create index on public.contributions (member_id, due_date);

-- ---------- payments ----------
create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  member_id     uuid not null references public.members(id) on delete cascade,
  amount        numeric(12,2) not null check (amount > 0),
  method        public.payment_method not null default 'mpesa',
  mpesa_code    text,
  payment_date  date not null default current_date,
  status        public.payment_status not null default 'pending',
  recorded_by   uuid references public.profiles(id),
  created_at    timestamptz not null default now()
);
-- An M-Pesa transaction code can only be claimed once.
create unique index payments_mpesa_code_uniq on public.payments (upper(mpesa_code)) where mpesa_code is not null;
create index on public.payments (member_id, payment_date desc);

-- ---------- claims ----------
create table public.claims (
  id                uuid primary key default gen_random_uuid(),
  claim_number      text unique not null
                      default ('CLM-' || extract(year from now())::int || '-' || lpad(nextval('public.claim_number_seq')::text, 3, '0')),
  member_id         uuid not null references public.members(id) on delete cascade,
  type              public.claim_type not null,
  description       text not null,
  amount_requested  numeric(12,2) not null check (amount_requested > 0),
  amount_approved   numeric(12,2),
  status            public.claim_status not null default 'submitted',
  submitted_date    date not null default current_date,
  reviewed_date     date,
  submitted_by      uuid references public.profiles(id),
  notes             text,
  created_at        timestamptz not null default now()
);
create index on public.claims (member_id, submitted_date desc);

-- ---------- documents (member files + claim attachments) ----------
create table public.documents (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid not null references public.members(id) on delete cascade,
  claim_id     uuid references public.claims(id) on delete cascade,
  name         text not null,
  type         public.doc_type not null default 'other',
  file_path    text not null,               -- path inside the 'member-documents' storage bucket
  uploaded_by  uuid references public.profiles(id),
  uploaded_at  timestamptz not null default now()
);
create index on public.documents (member_id);
create index on public.documents (claim_id);

-- ---------- notifications ----------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  message     text not null,
  type        public.notif_type not null default 'system',
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ---------- plan change requests ----------
create table public.plan_change_requests (
  id                 uuid primary key default gen_random_uuid(),
  member_id          uuid not null references public.members(id) on delete cascade,
  requested_plan_id  uuid not null references public.plans(id),
  requested_grade    text,
  status             public.request_status not null default 'pending',
  created_at         timestamptz not null default now()
);
create index on public.plan_change_requests (member_id);
