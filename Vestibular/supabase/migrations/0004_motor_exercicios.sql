-- =====================================================================
-- Sistema de Estudos UFRGS · Etapa 4 · Motor de exercícios
-- Rode DEPOIS do 0001 e do 0002. Pode ser rodado de novo.
--
-- O que faz:
--  1. questions.codigo: identificador estável de cada questão
--     (ex.: matematica-m01-a01-f01) para o banco de questões poder ser
--     regerado sem duplicar (etapa 7).
--  2. Esconde gabarito e explicação do site: o navegador só lê enunciado
--     e alternativas. A correção sai das funções abaixo.
--  3. quiz_sessions guarda as questões sorteadas, a aula de origem e o
--     tempo limite (simulados).
--  4. Funções: sortear_questoes, responder_questao, finalizar_quiz,
--     correcao_quiz e estoque_questoes.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Código estável das questões
-- ---------------------------------------------------------------------
alter table public.questions add column if not exists codigo text;
create unique index if not exists questions_codigo_key on public.questions (codigo);
create index if not exists questions_lesson_topic_idx on public.questions (lesson_id, topic) where active;

-- ---------------------------------------------------------------------
-- 2. Gabarito escondido: só as colunas abaixo são legíveis pelo site
-- ---------------------------------------------------------------------
revoke select on public.questions from authenticated;
grant select (id, codigo, lesson_id, topic, difficulty, statement, options, image_url, active)
  on public.questions to authenticated;

-- ---------------------------------------------------------------------
-- 3. Sessões de exercícios
-- ---------------------------------------------------------------------
alter table public.quiz_sessions add column if not exists question_ids uuid[] not null default '{}';
alter table public.quiz_sessions add column if not exists lesson_id text references public.lessons(id) on delete set null;
alter table public.quiz_sessions add column if not exists time_limit_s int;
create index if not exists quiz_sessions_lesson_idx on public.quiz_sessions (lesson_id);

-- Uma resposta por questão em cada sessão.
create unique index if not exists attempts_session_question_key
  on public.attempts (session_id, question_id) where session_id is not null;

-- ---------------------------------------------------------------------
-- 4a. Sorteio
--   p_foco:
--     'novas' → evita as questões vistas nos últimos p_dias_sem_repetir
--               dias; se faltar, usa as vistas há mais tempo primeiro.
--     'misto' → primeiro as que você errou na última vez, depois novas.
--     'erros' → só as que você errou na última vez.
--   Dentro de cada grupo a ordem é aleatória, e as dificuldades e aulas
--   são intercaladas para a lista não ficar concentrada numa só.
-- ---------------------------------------------------------------------
create or replace function public.sortear_questoes(
  p_aulas             text[],
  p_dificuldades      public.dificuldade[] default null,
  p_assuntos          text[] default null,
  p_qtd               int default 10,
  p_foco              text default 'novas',
  p_dias_sem_repetir  int default 7
)
returns table (id uuid, lesson_id text, topic text, difficulty public.dificuldade)
language sql
security invoker
set search_path = ''
as $$
  with historico as (
    select distinct on (a.question_id)
           a.question_id, a.answered_at as visto_em, a.is_correct as acertou
    from public.attempts a
    where a.user_id = (select auth.uid())
    order by a.question_id, a.answered_at desc
  ),
  candidatas as (
    select q.id, q.lesson_id, q.topic, q.difficulty, h.visto_em, h.acertou
    from public.questions q
    left join historico h on h.question_id = q.id
    where q.active
      and q.lesson_id = any (p_aulas)
      and (p_dificuldades is null or cardinality(p_dificuldades) = 0 or q.difficulty = any (p_dificuldades))
      and (p_assuntos is null or cardinality(p_assuntos) = 0 or q.topic = any (p_assuntos))
      and (p_foco <> 'erros' or h.acertou = false)
  ),
  ordenadas as (
    select c.*,
      case
        when p_foco in ('misto', 'erros') and c.acertou = false then 0
        when c.visto_em is null then 1
        when c.visto_em < now() - make_interval(days => greatest(p_dias_sem_repetir, 0)) then 2
        else 3
      end as grupo,
      random() as sorte
    from candidatas c
  ),
  intercaladas as (
    select o.*,
      row_number() over (partition by o.grupo, o.lesson_id, o.difficulty order by o.sorte) as rodada
    from ordenadas o
  )
  select i.id, i.lesson_id, i.topic, i.difficulty
  from intercaladas i
  order by i.grupo,
           case when i.grupo = 3 then i.visto_em end asc nulls last,
           i.rodada,
           i.sorte
  limit greatest(least(coalesce(p_qtd, 10), 60), 1);
$$;

-- ---------------------------------------------------------------------
-- 4b. Responder uma questão (registra a tentativa e devolve a correção)
-- ---------------------------------------------------------------------
create or replace function public.responder_questao(
  p_sessao   uuid,
  p_questao  uuid,
  p_escolha  smallint,
  p_segundos int default null
)
returns table (correta smallint, explicacao text, acertou boolean, finalizada boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.quiz_sessions%rowtype;
  q record;
  ok boolean;
  n_respostas int;
begin
  select * into s from public.quiz_sessions where quiz_sessions.id = p_sessao;
  if not found or s.user_id is distinct from (select auth.uid()) then
    raise exception 'Sessão não encontrada.';
  end if;
  if s.finished_at is not null then
    raise exception 'Esta sessão já foi encerrada.';
  end if;
  if not (p_questao = any (s.question_ids)) then
    raise exception 'A questão não faz parte desta sessão.';
  end if;

  select qq.correct_index, qq.explanation into q from public.questions qq where qq.id = p_questao;
  ok := p_escolha is not null and p_escolha = q.correct_index;

  insert into public.attempts (session_id, user_id, question_id, chosen_index, is_correct, seconds_spent)
  values (p_sessao, s.user_id, p_questao, p_escolha, ok, greatest(0, least(coalesce(p_segundos, 0), 3600)))
  on conflict (session_id, question_id) where session_id is not null do nothing;

  if not found then
    -- Já respondida (clique duplo): devolve a correção sem contar de novo.
    select a.is_correct into ok from public.attempts a where a.session_id = p_sessao and a.question_id = p_questao;
  else
    update public.quiz_sessions
       set total = total + 1,
           correct = correct + case when ok then 1 else 0 end
     where quiz_sessions.id = p_sessao;
  end if;

  select count(*) into n_respostas from public.attempts a where a.session_id = p_sessao;
  if n_respostas >= cardinality(s.question_ids) then
    update public.quiz_sessions set finished_at = now() where quiz_sessions.id = p_sessao and finished_at is null;
  end if;

  return query select q.correct_index::smallint, q.explanation, ok, n_respostas >= cardinality(s.question_ids);
end $$;

-- ---------------------------------------------------------------------
-- 4c. Encerrar a sessão (tempo do simulado esgotado ou "terminar agora")
-- ---------------------------------------------------------------------
create or replace function public.finalizar_quiz(p_sessao uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.quiz_sessions
     set finished_at = coalesce(finished_at, now())
   where id = p_sessao and user_id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------
-- 4d. Correção completa de uma sessão já encerrada
-- ---------------------------------------------------------------------
create or replace function public.correcao_quiz(p_sessao uuid)
returns table (
  ordem int, id uuid, lesson_id text, topic text, difficulty public.dificuldade,
  correta smallint, explicacao text, escolha smallint, acertou boolean
)
language sql
security definer
set search_path = ''
as $$
  select x.ordem::int, q.id, q.lesson_id, q.topic, q.difficulty,
         q.correct_index, q.explanation, a.chosen_index, a.is_correct
  from public.quiz_sessions s
  cross join lateral unnest(s.question_ids) with ordinality as x(qid, ordem)
  join public.questions q on q.id = x.qid
  left join public.attempts a on a.session_id = s.id and a.question_id = q.id
  where s.id = p_sessao
    and s.user_id = (select auth.uid())
    and s.finished_at is not null
  order by x.ordem;
$$;

-- ---------------------------------------------------------------------
-- 4e. Quantas questões existem (e quantas você já viu) por aula,
--     assunto e dificuldade. Devolve um JSON só (sem limite de linhas).
-- ---------------------------------------------------------------------
create or replace function public.estoque_questoes(p_prefixo text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'aula', t.lesson_id, 'assunto', t.topic, 'dificuldade', t.difficulty,
           'total', t.total, 'vistas', t.vistas, 'erradas', t.erradas)), '[]'::jsonb)
  from (
    select q.lesson_id, q.topic, q.difficulty, count(*) as total,
           count(h.question_id) as vistas,
           count(h.question_id) filter (where not h.acertou) as erradas
    from public.questions q
    left join (
      select distinct on (a.question_id) a.question_id, a.is_correct as acertou
      from public.attempts a
      where a.user_id = (select auth.uid())
      order by a.question_id, a.answered_at desc
    ) h on h.question_id = q.id
    where q.active and q.lesson_id like p_prefixo || '%'
    group by q.lesson_id, q.topic, q.difficulty
  ) t;
$$;

-- ---------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------
revoke execute on function public.sortear_questoes(text[], public.dificuldade[], text[], int, text, int) from public, anon;
revoke execute on function public.responder_questao(uuid, uuid, smallint, int) from public, anon;
revoke execute on function public.finalizar_quiz(uuid) from public, anon;
revoke execute on function public.correcao_quiz(uuid) from public, anon;
revoke execute on function public.estoque_questoes(text) from public, anon;
grant execute on function public.sortear_questoes(text[], public.dificuldade[], text[], int, text, int) to authenticated;
grant execute on function public.responder_questao(uuid, uuid, smallint, int) to authenticated;
grant execute on function public.finalizar_quiz(uuid) to authenticated;
grant execute on function public.correcao_quiz(uuid) to authenticated;
grant execute on function public.estoque_questoes(text) to authenticated;
