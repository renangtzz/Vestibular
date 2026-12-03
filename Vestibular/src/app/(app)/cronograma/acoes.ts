"use server";

import { refresh } from "next/cache";
import { MATERIAS } from "@/data/curriculo";
import { createClient, getUsuario } from "@/lib/supabase/server";
import { gerarCronograma, MINUTOS_MIN, type ConfigPlano, type ItemPlano } from "@/lib/cronograma/gerador";
import { aulasConcluidas, planoAtivo, todasAsLinhas, type LinhaItem, type Plano } from "@/lib/cronograma/dados";
import { diaDoInstante, hoje, valido, type Dia } from "@/lib/cronograma/datas";

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; erro: string };
type Cliente = Awaited<ReturnType<typeof createClient>>;

const SEM_LOGIN = { ok: false as const, erro: "Entre na sua conta para salvar o cronograma." };
const FALHOU = { ok: false as const, erro: "Não foi possível salvar. Tente de novo." };

function validar(c: ConfigPlano): string | null {
  const slugs = new Set(MATERIAS.map((m) => m.slug));
  if (!valido(c.inicio)) return "Data de início inválida.";
  if (c.alvo !== null && (!valido(c.alvo) || c.alvo <= c.inicio)) return "A data-alvo precisa ser depois do início.";
  if (!Array.isArray(c.diasSemana) || !c.diasSemana.length || c.diasSemana.some((d) => !Number.isInteger(d) || d < 0 || d > 6))
    return "Escolha pelo menos um dia da semana.";
  if (!Number.isFinite(c.minutosPorDia) || c.minutosPorDia < MINUTOS_MIN || c.minutosPorDia > 960) return "Tempo por dia inválido.";
  if (!c.materias.length || c.materias.some((m) => !slugs.has(m))) return "Escolha pelo menos uma matéria.";
  if (c.prioridades.some((m) => !c.materias.includes(m))) return "Prioridade fora das matérias escolhidas.";
  return null;
}

/**
 * Refaz o plano a partir de hoje: mantém o que já foi feito e o que foi
 * arrastado à mão para hoje ou depois; o resto é gerado de novo.
 */
async function regerar(supabase: Cliente, plano: Plano, hojeDia: Dia): Promise<{ itens: number }> {
  const concluidas = await aulasConcluidas(supabase);

  const feitos = await todasAsLinhas<Pick<LinhaItem, "lesson_id" | "review_stage" | "day" | "done_at">>((a, b) =>
    supabase.from("plan_items").select("lesson_id, review_stage, day, done_at")
      .eq("plan_id", plano.id).eq("done", true).order("day").range(a, b) as never,
  );
  const revisoesFeitas = new Set<string>();
  for (const f of feitos) {
    if (f.review_stage) revisoesFeitas.add(`${f.lesson_id}:${f.review_stage}`);
    else if (!concluidas.has(f.lesson_id)) concluidas.set(f.lesson_id, f.done_at ? diaDoInstante(f.done_at) : f.day);
  }

  const { data: presos } = await supabase.from("plan_items").select("id, day, ord, kind, lesson_id, minutes, review_stage")
    .eq("plan_id", plano.id).eq("done", false).eq("pinned", true).gte("day", hojeDia);
  const fixos: ItemPlano[] = [];
  const presosVelhos: string[] = [];
  for (const p of presos ?? []) {
    const repetido = p.review_stage ? revisoesFeitas.has(`${p.lesson_id}:${p.review_stage}`) : concluidas.has(p.lesson_id as string);
    if (repetido) presosVelhos.push(p.id as string);
    else fixos.push({ dia: p.day as Dia, ordem: p.ord as number, tipo: p.kind as ItemPlano["tipo"], aulaId: p.lesson_id as string,
      minutos: p.minutes as number, etapaRevisao: (p.review_stage as ItemPlano["etapaRevisao"]) ?? null, fixo: true });
  }

  const apagar = [
    supabase.from("plan_items").delete().eq("plan_id", plano.id).eq("done", false).eq("pinned", false),
    supabase.from("plan_items").delete().eq("plan_id", plano.id).eq("done", false).eq("pinned", true).lt("day", hojeDia),
  ];
  if (presosVelhos.length) apagar.push(supabase.from("plan_items").delete().in("id", presosVelhos));
  for (const r of await Promise.all(apagar)) if (r.error) throw r.error;

  const { itens } = gerarCronograma({ config: plano.config, hoje: hojeDia, concluidas, revisoesFeitas, fixos });
  const novos = itens.filter((i) => !i.fixo).map((i) => ({
    plan_id: plano.id, day: i.dia, ord: i.ordem, kind: i.tipo, lesson_id: i.aulaId, minutes: i.minutos, review_stage: i.etapaRevisao,
  }));
  for (let k = 0; k < novos.length; k += 500) {
    const { error } = await supabase.from("plan_items").insert(novos.slice(k, k + 500));
    if (error) throw error;
  }
  await supabase.from("study_plans").update({ reorganized_on: hojeDia, updated_at: new Date().toISOString() }).eq("id", plano.id);
  return { itens: novos.length };
}

/** Cria o plano ou troca as configurações do plano ativo, e gera os itens. */
export async function salvarPlano(config: ConfigPlano): Promise<Resultado> {
  const erro = validar(config);
  if (erro) return { ok: false, erro };
  const usuario = await getUsuario();
  if (!usuario) return SEM_LOGIN;
  const supabase = await createClient();
  const linha = {
    start_date: config.inicio,
    target_date: config.alvo,
    weekdays: [...new Set(config.diasSemana)].sort((a, b) => a - b),
    minutes_per_day: Math.round(config.minutosPorDia),
    subjects: MATERIAS.map((m) => m.slug).filter((s) => config.materias.includes(s)),
    priorities: MATERIAS.map((m) => m.slug).filter((s) => config.prioridades.includes(s)),
    updated_at: new Date().toISOString(),
  };
  try {
    const atual = await planoAtivo(supabase);
    let id = atual?.id;
    if (id) {
      const { error } = await supabase.from("study_plans").update(linha).eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from("study_plans").insert({ ...linha, name: "Meu cronograma", active: true }).select("id").single();
      if (error) throw error;
      id = data.id as string;
    }
    if (config.alvo) await supabase.from("profiles").update({ target_date: config.alvo }).eq("user_id", usuario.id);
    await regerar(supabase, { id, config: { ...config, diasSemana: linha.weekdays }, reorganizadoEm: null }, hoje());
  } catch {
    return FALHOU;
  }
  refresh();
  return { ok: true };
}

/** Reorganiza o plano a partir de hoje (atrasos voltam para a fila). */
export async function reorganizar(): Promise<Resultado<{ itens: number }>> {
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const plano = await planoAtivo(supabase);
  if (!plano) return { ok: false, erro: "Você ainda não tem um cronograma." };
  try {
    const r = await regerar(supabase, plano, hoje());
    refresh();
    return { ok: true, itens: r.itens };
  } catch {
    return FALHOU;
  }
}

/** Marca um item do dia como feito (aulas e atividades também contam como concluídas). */
export async function marcarItem(id: string, feito: boolean): Promise<Resultado> {
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const { data, error } = await supabase.from("plan_items")
    .update({ done: feito, done_at: feito ? new Date().toISOString() : null })
    .eq("id", id).select("lesson_id, review_stage").maybeSingle();
  if (error || !data) return FALHOU;
  if (data.review_stage === null && data.lesson_id) {
    const r = await supabase.rpc("marcar_aula", { p_lesson: data.lesson_id, p_concluida: feito });
    if (r.error) return FALHOU;
  }
  refresh();
  return { ok: true };
}

/** Muda o item de dia (arrastar no calendário). O item fica preso nesse dia. */
export async function moverItem(id: string, dia: Dia): Promise<Resultado> {
  if (!valido(dia)) return { ok: false, erro: "Dia inválido." };
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const { data: ult } = await supabase.from("plan_items").select("ord, plan_id").eq("id", id).maybeSingle();
  if (!ult) return FALHOU;
  const { data: noDia } = await supabase.from("plan_items").select("ord").eq("plan_id", ult.plan_id).eq("day", dia)
    .order("ord", { ascending: false }).limit(1);
  const ord = Math.min(32000, ((noDia?.[0]?.ord as number | undefined) ?? -1) + 1);
  const { error } = await supabase.from("plan_items").update({ day: dia, ord, pinned: true }).eq("id", id);
  if (error) return FALHOU;
  refresh();
  return { ok: true };
}

/** Apaga o cronograma (o progresso nas aulas continua salvo). */
export async function excluirPlano(): Promise<Resultado> {
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const { error } = await supabase.from("study_plans").delete().eq("active", true);
  if (error) return FALHOU;
  refresh();
  return { ok: true };
}
