-- CropXpert Supabase PostgreSQL Schema
-- Run this in Supabase SQL Editor.
-- Note: LangGraph AsyncPostgresSaver.setup() automatically creates its own
-- checkpoint tables (checkpoints, checkpoint_blobs, checkpoint_writes, checkpoint_migrations).

create extension if not exists "pgcrypto";
-- Uncomment below if you later add vector embeddings for RAG:
-- create extension if not exists "vector";

create table if not exists public.user_profiles (
    id uuid primary key default gen_random_uuid(),
    auth_user_id uuid unique,
    name text not null,
    phone text,
    language text not null default 'en',
    latitude double precision,
    longitude double precision,
    address text,
    farm_size double precision,
    soil_type text,
    created_at timestamptz not null default now()
);

create table if not exists public.scans (
    scan_id text primary key,
    session_id text not null,
    label text not null,
    detections jsonb not null,
    max_confidence double precision not null,
    needs_clarification boolean not null,
    image_url text not null default '',
    created_at timestamptz not null default now()
);

create index if not exists idx_scans_session_created
    on public.scans (session_id, created_at desc);

create table if not exists public.advice_runs (
    id bigserial primary key,
    session_id text not null,
    scan_id text,
    message text not null,
    detected_labels jsonb not null default '[]'::jsonb,
    intent text,
    tools_used jsonb not null default '[]'::jsonb,
    citations jsonb not null default '[]'::jsonb,
    response text,
    safety_notice text,
    created_at timestamptz not null default now()
);

create index if not exists idx_advice_runs_session_created
    on public.advice_runs (session_id, created_at desc);

create table if not exists public.crops (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.user_profiles(id) on delete cascade,
    name text not null,
    sowing_date date,
    harvest_date date,
    color text default '#4CAF50',
    created_at timestamptz not null default now()
);

create table if not exists public.crop_notes (
    id uuid primary key default gen_random_uuid(),
    crop_id uuid references public.crops(id) on delete cascade,
    note_text text not null,
    is_voice_note boolean not null default false,
    created_at timestamptz not null default now()
);

create table if not exists public.community_posts (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.user_profiles(id) on delete set null,
    user_name text not null,
    content text not null,
    image_urls jsonb not null default '[]'::jsonb,
    likes integer not null default 0,
    created_at timestamptz not null default now()
);

create table if not exists public.community_comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid references public.community_posts(id) on delete cascade,
    user_id uuid references public.user_profiles(id) on delete set null,
    user_name text not null,
    content text not null,
    created_at timestamptz not null default now()
);
