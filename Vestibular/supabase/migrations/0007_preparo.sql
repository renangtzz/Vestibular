-- =====================================================================
-- Sistema de Estudos UFRGS · Etapa 5 · Painel de % de preparo
-- Rode DEPOIS do 0004 (motor de exercícios) e do 0006 (cronograma).
-- Numerado 0007 porque 0005 e 0006 já existem. Pode ser rodado de novo.
--
-- Domínio de cada aula de conteúdo (0 a 100), calculado na hora:
--  1. Pega a última resposta a cada questão da aula e fica com as 20
--     questões respondidas mais recentemente.
--  2. Acerto ponderado: fácil 0,5 · médio 1 · difícil 1,5.
--  3. Confiança: precisa de respostas que somem peso 10 (ex.: 10 médias)
--     para o acerto valer inteiro; se a aula tem menos questões no banco,
--     basta o peso de todas elas.
--  4. Aula concluída e ainda sem exercícios vale 25.
--  5. Esquecimento: mais de 30 dias sem atividade na aula (exercício,
--     conclusão, visita ou revisão do cronograma), o domínio cai 0,5% ao
--     dia, até a metade.
-- Os pesos das matérias e as médias ficam no site (src/lib/preparo.ts).
-- =====================================================================

-- Pesos personalizados: {"matematica": 35, "fisica": 30, ...}. null = padrão.
alter table public.profiles drop constraint if exists profiles_subject_weights_check;
alter table public.profiles add constraint profiles_subject_weights_check
  check (subject_weights is null or jsonb_typeof(subject_weights) = 'object');

create index if not exists questions_lesson_active_idx on public.questions (lesson_id) where active;
create index if not exists attempts_user_answered_idx on public.attempts (user_id, answered_at);

-- ---------------------------------------------------------------------
-- Domínio de cada aula em um instante (p_ate). Só devolve aulas com
-- alguma atividade; as outras valem 0.
-- ---------------------------------------------------------------------
create or replace function public.dominio_aulas(p_ate timestamptz default now())
returns table (
  lesson_id   text,
  dominio     numeric,   -- 0 a 100, já com esquecimento
  acerto      numeric,   -- 0 a 100, acerto ponderado nas últimas 20 (null se não respondeu)
  respondidas int,
  acertos     int,
  concluida   boolean,
  ultima      timestamptz,
  dias_sem    int,
  fator       numeric    -- 1 = sem esquecimento; 0,5 = mínimo
)
language sql
stable
security invoker
set search_path = ''
as $$
  with ultimas as (
    select distinct on (a.question_id)
           a.question_id, a.is_correct, a.answered_at, q.lesson_id,
           case q.difficulty when 'facil' then 0.5 when 'medio' then 1.0 else 1.5 end as peso
    from public.attempts a
    join public.questions q on q.id = a.question_id
    where a.user_id = (select auth.uid()) and a.answered_at <= p_ate
    order by a.question_id, a.answered_at desc
  ),
  recentes as (
    select u.*, row_number() over (partition by u.lesson_id order by u.answered_at desc) as rn
    from ultimas u
  ),
  respostas as (
    select r.lesson_id,
           sum(r.peso) as peso,
           coalesce(sum(r.peso) filter (where r.is_correct), 0) as peso_ok,
           count(*)::int as n,
           (count(*) filter (where r.is_correct))::int as ok,
           max(r.answered_at) as ultima
    from recentes r
    where r.rn <= 20
    group by r.lesson_id
  ),
  banco as (
    select q.lesson_id,
           sum(case q.difficulty when 'facil' then 0.5 when 'medio' then 1.0 else 1.5 end) as peso_total
    from public.questions q
    where q.active and q.lesson_id in (select lesson_id from respostas)
    group by q.lesson_id
  ),
  estudo as (
    select lp.lesson_id,
           (lp.status = 'concluida' and coalesce(lp.completed_at, lp.last_viewed_at) <= p_ate) as concluida,
           greatest(
             case when lp.completed_at <= p_ate then lp.completed_at end,
             case when lp.last_viewed_at <= p_ate then lp.last_viewed_at end
           ) as quando
    from public.lesson_progress lp
    where lp.user_id = (select auth.uid())
  ),
  revisoes as (
    select pi.lesson_id, max(pi.done_at) as quando
    from public.plan_items pi
    where pi.user_id = (select auth.uid()) and pi.done and pi.kind = 'revisao'
      and pi.done_at <= p_ate and pi.lesson_id is not null
    group by pi.lesson_id
  ),
  juntas as (
    select coalesce(r.lesson_id, e.lesson_id, v.lesson_id) as lesson_id,
           r.peso, r.peso_ok, r.n, r.ok,
           coalesce(e.concluida, false) as concluida,
           greatest(r.ultima, e.quando, v.quando) as ultima,
           b.peso_total
    from respostas r
    full join estudo e on e.lesson_id = r.lesson_id
    full join revisoes v on v.lesson_id = coalesce(r.lesson_id, e.lesson_id)
    left join banco b on b.lesson_id = r.lesson_id
  ),
  calculo as (
    select j.*,
           case when j.peso > 0 then j.peso_ok / j.peso end as taxa,
           case when j.peso > 0
                then least(1.0, j.peso / greatest(least(10.0, coalesce(j.peso_total, j.peso)), 0.5))
                else 0 end as confianca,
           greatest(0, floor(extract(epoch from (p_ate - j.ultima)) / 86400))::int as dias
    from juntas j
    where j.ultima is not null
  )
  select c.lesson_id,
         round(100 * greatest(coalesce(c.taxa, 0) * c.confianca, case when c.concluida then 0.25 else 0 end)
               * greatest(0.5, 1 - 0.005 * greatest(c.dias - 30, 0)), 1) as dominio,
         round(100 * c.taxa, 1) as acerto,
         coalesce(c.n, 0), coalesce(c.ok, 0),
         c.concluida, c.ultima, c.dias,
         round(greatest(0.5, 1 - 0.005 * greatest(c.dias - 30, 0)), 3) as fator
  from calculo c
  join public.lessons l on l.id = c.lesson_id and l.kind = 'conteudo';
$$;

-- ---------------------------------------------------------------------
-- Tudo que o painel precisa, num JSON só:
--  aulas:    domínio atual de cada aula com atividade
--  semanas:  média de domínio por matéria no fim de cada uma das
--            últimas p_semanas semanas (para o gráfico de evolução),
--            com questões respondidas e acertos na semana
--  assuntos: acerto por assunto (questions.topic) nos últimos 60 dias
--  pesos:    pesos personalizados (profiles.subject_weights) ou null
-- ---------------------------------------------------------------------
create or replace function public.painel_preparo(p_semanas int default 12)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select greatest(2, least(coalesce(p_semanas, 12), 52)) as n
  ),
  totais as (
    select m.subject_slug, count(*) as aulas
    from public.lessons l join public.modules m on m.id = l.module_id
    where l.kind = 'conteudo'
    group by m.subject_slug
  ),
  fins as (
    select k, now() - make_interval(days => 7 * k) as fim
    from params, generate_series(0, (select n from params) - 1) as k
  ),
  semanas as (
    select f.k, f.fim,
      (select coalesce(jsonb_object_agg(t.subject_slug, round(coalesce(s.soma, 0) / t.aulas, 2)), '{}'::jsonb)
       from totais t
       left join (
         select split_part(d.lesson_id, '-', 1) as slug, sum(d.dominio) as soma
         from public.dominio_aulas(f.fim) d
         group by 1
       ) s on s.slug = t.subject_slug) as materias,
      (select count(*) from public.attempts a
        where a.user_id = (select auth.uid()) and a.answered_at > f.fim - interval '7 days' and a.answered_at <= f.fim) as respondidas,
      (select count(*) from public.attempts a
        where a.user_id = (select auth.uid()) and a.is_correct and a.answered_at > f.fim - interval '7 days' and a.answered_at <= f.fim) as acertos
    from fins f
  ),
  assuntos as (
    select q.lesson_id, q.topic, count(*) as n, count(*) filter (where a.is_correct) as ok
    from public.attempts a join public.questions q on q.id = a.question_id
    where a.user_id = (select auth.uid()) and a.answered_at > now() - interval '60 days' and q.topic is not null
    group by q.lesson_id, q.topic
  )
  select jsonb_build_object(
    'aulas', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', d.lesson_id, 'dominio', d.dominio, 'acerto', d.acerto, 'respondidas', d.respondidas,
                'acertos', d.acertos, 'concluida', d.concluida, 'ultima', d.ultima, 'dias', d.dias_sem, 'fator', d.fator)), '[]'::jsonb)
              from public.dominio_aulas(now()) d),
    'semanas', (select coalesce(jsonb_agg(jsonb_build_object(
                  'fim', s.fim, 'materias', s.materias, 'respondidas', s.respondidas, 'acertos', s.acertos) order by s.k desc), '[]'::jsonb)
                from semanas s),
    'assuntos', (select coalesce(jsonb_agg(jsonb_build_object('aula', x.lesson_id, 'assunto', x.topic, 'n', x.n, 'ok', x.ok)), '[]'::jsonb)
                 from assuntos x),
    'pesos', (select p.subject_weights from public.profiles p where p.user_id = (select auth.uid()))
  );
$$;

revoke execute on function public.dominio_aulas(timestamptz) from public, anon;
revoke execute on function public.painel_preparo(int) from public, anon;
grant execute on function public.dominio_aulas(timestamptz) to authenticated;
grant execute on function public.painel_preparo(int) to authenticated;
