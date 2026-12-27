-- Every table is LOGGED on purpose: problems do not change, so generated content must survive
-- crashes and Neon compute suspends (both empty UNLOGGED tables).
create table if not exists users (
  id text primary key, -- sha256 of the install's random token
  created_at timestamptz not null default now()
);
create table if not exists problems (
  slug text primary key,
  title text not null,
  difficulty text,
  topic text,
  hints jsonb not null,
  explanation text not null
);
create table if not exists llm_cache (
  key text primary key, -- sha256 of everything that went into the prompt
  slug text not null,
  content text not null,
  model text not null,
  created_at timestamptz not null default now()
);
create index if not exists llm_cache_created on llm_cache (created_at);
create table if not exists journal (
  user_id text not null references users (id) on delete cascade,
  slug text not null,
  entry jsonb not null,
  primary key (user_id, slug)
);
