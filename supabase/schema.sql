-- Run this SQL in your Supabase Project -> SQL Editor

create extension if not exists "pgcrypto";

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'default-student',
  subject text not null,
  title text not null,
  topic text not null default '',
  deadline text not null default '',
  submission_method text not null default '',
  group_size text not null default 'Individual',
  deliverables text not null default '',
  source text not null default 'text',
  language text not null default 'English',
  status text not null default 'pending' check (status in ('pending', 'completed')),
  confidence text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  uncertainty_note text not null default '',
  conflict_note text not null default '',
  calendar_approved boolean not null default false,
  calendar_event_id text,
  calendar_event_link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_status on public.tasks (user_id, status);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'default-student',
  source_type text not null,
  language text not null default 'English',
  summary text not null,
  raw_excerpt text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_announcements_user_created on public.announcements (user_id, created_at desc);

create table if not exists public.calendar_tokens (
  user_id text primary key,
  email text,
  tokens jsonb not null,
  updated_at timestamptz not null default now()
);

