-- =====================================================================
-- Sistema de Estudos UFRGS · Etapa 2 · Progresso nas aulas
-- Rode DEPOIS do 0002 (que agora cadastra as 940 aulas).
-- Pode ser rodado de novo.
-- =====================================================================

-- Registra uma visita à aula e soma tempo de estudo (no máximo 5 min por chamada).
-- A página da aula chama com 0 ao abrir e com 60 a cada minuto com a aba visível.
-- Não rebaixa uma aula já concluída.
create or replace function public.registrar_estudo(p_lesson text, p_segundos int default 0)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.lesson_progress (user_id, lesson_id, seconds_studied, last_viewed_at)
  values ((select auth.uid()), p_lesson, greatest(0, least(coalesce(p_segundos, 0), 300)), now())
  on conflict (user_id, lesson_id) do update
    set seconds_studied = public.lesson_progress.seconds_studied + excluded.seconds_studied,
        last_viewed_at  = now();
$$;

-- Marca (ou desmarca) a aula como concluída.
create or replace function public.marcar_aula(p_lesson text, p_concluida boolean)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.lesson_progress (user_id, lesson_id, status, completed_at, last_viewed_at)
  values (
    (select auth.uid()), p_lesson,
    case when p_concluida then 'concluida' else 'em_andamento' end::public.status_aula,
    case when p_concluida then now() end,
    now()
  )
  on conflict (user_id, lesson_id) do update
    set status         = excluded.status,
        completed_at   = excluded.completed_at,
        last_viewed_at = now();
$$;

revoke execute on function public.registrar_estudo(text, int)  from public, anon;
revoke execute on function public.marcar_aula(text, boolean)   from public, anon;
grant  execute on function public.registrar_estudo(text, int)  to authenticated;
grant  execute on function public.marcar_aula(text, boolean)   to authenticated;

-- Consultas de progresso por matéria/módulo usam o prefixo do id da aula.
create index if not exists lesson_progress_user_status_idx
  on public.lesson_progress (user_id, status);
