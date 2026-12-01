-- Teron Phase 1-6 Supabase Schema with Row Level Security (RLS)

create extension if not exists "uuid-ossp";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.projects (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  description text default '' not null,
  framework text default 'react-vite-tailwind' not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.project_files (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references public.projects(id) on delete cascade not null,
  path text not null,
  content text default '' not null,
  language text default 'typescript' not null,
  updated_at timestamptz default now() not null,
  unique (project_id, path)
);

create table if not exists public.conversations (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references public.projects(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text default 'Main Workspace Chat' not null,
  created_at timestamptz default now() not null
);

create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  role text check (role in ('user', 'assistant', 'system')) not null,
  content text not null,
  plan text,
  operations jsonb default '[]'::jsonb,
  provider text,
  model text,
  created_at timestamptz default now() not null
);

create table if not exists public.generations (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references public.projects(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null,
  model text not null,
  prompt text not null,
  status text check (status in ('pending', 'completed', 'failed')) not null,
  error_message text,
  created_at timestamptz default now() not null
);

create table if not exists public.project_versions (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references public.projects(id) on delete cascade not null,
  label text not null,
  summary text default '' not null,
  snapshot jsonb not null,
  created_at timestamptz default now() not null
);

create table if not exists public.provider_settings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null,
  base_url text,
  default_model text,
  is_enabled boolean default true not null,
  updated_at timestamptz default now() not null,
  unique (user_id, provider)
);

create table if not exists public.deployments (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references public.projects(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text default 'vercel' not null,
  deployment_url text,
  status text not null,
  logs text default '',
  created_at timestamptz default now() not null
);

create table if not exists public.usage_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete set null,
  provider text not null,
  model text not null,
  input_tokens integer default 0 not null,
  output_tokens integer default 0 not null,
  duration_ms integer default 0 not null,
  status text default 'success' not null,
  created_at timestamptz default now() not null
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_files enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.generations enable row level security;
alter table public.project_versions enable row level security;
alter table public.provider_settings enable row level security;
alter table public.deployments enable row level security;
alter table public.usage_records enable row level security;

-- Policies
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own project files" on public.project_files
  for all using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

create policy "Users manage own conversations" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own messages" on public.messages
  for all using (
    exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );

create policy "Users manage own generations" on public.generations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own project versions" on public.project_versions
  for all using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

create policy "Users manage own provider settings" on public.provider_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own deployments" on public.deployments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own usage records" on public.usage_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
