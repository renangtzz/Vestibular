-- =====================================================================
-- Sistema de Estudos UFRGS · Etapa 6 · Cronograma
-- Rode DEPOIS do 0001 (as tabelas study_plans e plan_items vêm de lá).
-- Numerado 0006 de propósito (número da etapa), para não colidir com o
-- SQL das etapas 4 e 5. Pode ser rodado de novo.
-- =====================================================================

-- Itens do plano
-- review_stage: 1, 7 ou 30 para revisão espaçada de uma aula; null para aula/atividade.
alter table public.plan_items add column if not exists review_stage smallint;
-- pinned: o item foi arrastado à mão e fica nesse dia quando o plano se reorganiza.
alter table public.plan_items add column if not exists pinned boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'plan_items_review_stage_check') then
    alter table public.plan_items
      add constraint plan_items_review_stage_check
      check (review_stage is null or (review_stage in (1, 7, 30) and kind = 'revisao'));
  end if;
end $$;

create index if not exists plan_items_plan_done_day_idx on public.plan_items (plan_id, done, day);

-- Plano
-- subjects: matérias incluídas no plano (slugs). priorities já existe (0001).
alter table public.study_plans add column if not exists subjects text[] not null
  default '{matematica,fisica,quimica,portugues,historia,geografia}';
alter table public.study_plans add column if not exists updated_at timestamptz not null default now();
-- Último dia em que o plano foi reorganizado (evita reorganizar em loop).
alter table public.study_plans add column if not exists reorganized_on date;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'study_plans_minutes_check') then
    alter table public.study_plans
      add constraint study_plans_minutes_check check (minutes_per_day between 15 and 960);
  end if;
end $$;

-- No máximo um plano ativo por usuário.
create unique index if not exists study_plans_um_ativo_idx on public.study_plans (user_id) where active;
