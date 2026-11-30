-- =====================================================================
-- Sistema de Estudos UFRGS · Etapa 1 · Esquema do banco
-- Rode no SQL Editor do Supabase (ou `supabase db push`).
-- Pode ser rodado de novo: usa "if not exists" e "or replace".
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
do $$ begin
  create type public.tipo_aula as enum ('conteudo', 'exercicios', 'revisao', 'simulado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dificuldade as enum ('facil', 'medio', 'dificil');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.status_aula as enum ('nao_iniciada', 'em_andamento', 'concluida');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Configuração interna (sem acesso pelo site)
-- ---------------------------------------------------------------------
create table if not exists public.app_config (
  id         boolean primary key default true check (id),
  max_users  int not null default 1
);
insert into public.app_config (id, max_users) values (true, 1) on conflict (id) do nothing;
alter table public.app_config enable row level security;
-- Sem políticas: ninguém acessa pelo site, só pelo painel/SQL.

-- ---------------------------------------------------------------------
-- Currículo (preenchido por 0002_seed_curriculo.sql e pela etapa 2)
-- ---------------------------------------------------------------------
create table if not exists public.subjects (
  slug        text primary key,
  name        text not null,
  ord         smallint not null,
  weight      numeric(5,2) not null default 0,      -- peso no % geral
  level_names text[] not null default '{}'
);

create table if not exists public.modules (
  id           text primary key,                    -- ex.: matematica-m01
  subject_slug text not null references public.subjects(slug) on delete cascade,
  number       smallint not null,
  title        text not null,
  level        smallint not null check (level between 1 and 3),
  unique (subject_slug, number)
);
create index if not exists modules_subject_idx on public.modules (subject_slug);

create table if not exists public.lessons (
  id            text primary key,                   -- ex.: matematica-m01-a03
  module_id     text not null references public.modules(id) on delete cascade,
  number        smallint not null check (number between 1 and 10),
  global_number smallint,                           -- número da aula na matéria (1..180)
  title         text not null,
  kind          public.tipo_aula not null default 'conteudo',
  content_path  text,                               -- ex.: content/matematica/m01/a03.mdx
  unique (module_id, number)
);
create index if not exists lessons_module_idx on public.lessons (module_id);

-- Banco de questões (etapa 4 e 7). Múltipla escolha, 5 alternativas como na UFRGS.
create table if not exists public.questions (
  id            uuid primary key default gen_random_uuid(),
  lesson_id     text not null references public.lessons(id) on delete cascade,
  topic         text,                               -- assunto, para filtrar
  difficulty    public.dificuldade not null,
  statement     text not null,                      -- Markdown + LaTeX ($...$)
  options       jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 5),
  correct_index smallint not null check (correct_index between 0 and 4),
  explanation   text not null,
  image_url     text,
  source        text,                               -- 'gemini', 'manual', 'ufrgs-2024' etc.
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);
create index if not exists questions_lesson_diff_idx on public.questions (lesson_id, difficulty) where active;

-- ---------------------------------------------------------------------
-- Dados do usuário
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  display_name    text,
  theme           text not null default 'escuro' check (theme in ('escuro', 'claro')),
  subject_weights jsonb,                            -- sobrescreve subjects.weight (etapa 5)
  target_date     date,                             -- início das aulas na UFRGS
  created_at      timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lesson_id       text not null references public.lessons(id) on delete cascade,
  status          public.status_aula not null default 'em_andamento',
  seconds_studied int not null default 0,
  last_viewed_at  timestamptz not null default now(),
  completed_at    timestamptz,
  primary key (user_id, lesson_id)
);

create table if not exists public.quiz_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mode        text not null check (mode in ('aula', 'assunto', 'lista', 'revisao', 'simulado')),
  filters     jsonb not null default '{}',          -- matérias, aulas, assuntos, dificuldades
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  total       smallint not null default 0,
  correct     smallint not null default 0
);
create index if not exists quiz_sessions_user_idx on public.quiz_sessions (user_id, started_at desc);

create table if not exists public.attempts (
  id            bigint generated always as identity primary key,
  session_id    uuid references public.quiz_sessions(id) on delete cascade,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id   uuid not null references public.questions(id) on delete cascade,
  chosen_index  smallint,
  is_correct    boolean not null,
  seconds_spent int,
  answered_at   timestamptz not null default now()
);
create index if not exists attempts_user_question_idx on public.attempts (user_id, question_id, answered_at desc);
create index if not exists attempts_session_idx on public.attempts (session_id);

-- "Esta questão está errada" (revisão manual)
create table if not exists public.question_reports (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  reason      text,
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists question_reports_user_idx on public.question_reports (user_id);
create index if not exists question_reports_question_idx on public.question_reports (question_id);

-- Cronograma (etapa 6)
create table if not exists public.study_plans (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name            text not null default 'Meu cronograma',
  start_date      date not null default current_date,
  target_date     date,
  weekdays        smallint[] not null default '{1,2,3,4,5}',  -- 0 = domingo
  minutes_per_day int not null default 120,
  priorities      text[] not null default '{}',               -- slugs das matérias
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);
create index if not exists study_plans_user_idx on public.study_plans (user_id);

create table if not exists public.plan_items (
  id        uuid primary key default gen_random_uuid(),
  plan_id   uuid not null references public.study_plans(id) on delete cascade,
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day       date not null,
  ord       smallint not null default 0,
  kind      text not null check (kind in ('aula', 'revisao', 'exercicios', 'simulado')),
  lesson_id text references public.lessons(id) on delete set null,
  minutes   int,
  done      boolean not null default false,
  done_at   timestamptz
);
create index if not exists plan_items_plan_day_idx on public.plan_items (plan_id, day);
create index if not exists plan_items_user_day_idx on public.plan_items (user_id, day);
create index if not exists plan_items_lesson_idx on public.plan_items (lesson_id);

-- ---------------------------------------------------------------------
-- Segurança (RLS)
-- ---------------------------------------------------------------------
alter table public.subjects         enable row level security;
alter table public.modules          enable row level security;
alter table public.lessons          enable row level security;
alter table public.questions        enable row level security;
alter table public.profiles         enable row level security;
alter table public.lesson_progress  enable row level security;
alter table public.quiz_sessions    enable row level security;
alter table public.attempts         enable row level security;
alter table public.question_reports enable row level security;
alter table public.study_plans      enable row level security;
alter table public.plan_items       enable row level security;

-- Currículo e questões: leitura para quem está logado; escrita só por migração.
do $$
declare t text;
begin
  foreach t in array array['subjects', 'modules', 'lessons', 'questions'] loop
    execute format('drop policy if exists "leitura logado" on public.%I', t);
    execute format('create policy "leitura logado" on public.%I for select to authenticated using (true)', t);
  end loop;
end $$;

-- Dados do usuário: cada um só vê e altera o que é seu.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'lesson_progress', 'quiz_sessions', 'attempts',
                           'question_reports', 'study_plans', 'plan_items'] loop
    execute format('drop policy if exists "dono" on public.%I', t);
    execute format(
      'create policy "dono" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Usuário único: bloqueia cadastro além de app_config.max_users
-- e cria o perfil automaticamente.
-- ---------------------------------------------------------------------
create or replace function public.limitar_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare limite int;
begin
  select max_users into limite from public.app_config where id;
  if (select count(*) from auth.users) >= coalesce(limite, 1) then
    raise exception 'Cadastro fechado: este site é de uso pessoal.';
  end if;
  return new;
end $$;

drop trigger if exists limitar_cadastro on auth.users;
create trigger limitar_cadastro
  before insert on auth.users
  for each row execute function public.limitar_cadastro();

create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)))
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists criar_perfil on auth.users;
create trigger criar_perfil
  after insert on auth.users
  for each row execute function public.criar_perfil();

revoke execute on function public.limitar_cadastro() from public, anon, authenticated;
revoke execute on function public.criar_perfil()     from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Permissões da API (o projeto foi criado sem conceder acesso automático
-- a tabelas novas; as políticas RLS acima continuam valendo)
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.subjects, public.modules, public.lessons, public.questions to authenticated;
grant select, insert, update, delete on
  public.profiles, public.lesson_progress, public.quiz_sessions, public.attempts,
  public.question_reports, public.study_plans, public.plan_items
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;
