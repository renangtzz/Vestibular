"use server";

import { refresh } from "next/cache";
import { MATERIAS, getAulaPorId } from "@/data/curriculo";
import { createClient, getUsuario } from "@/lib/supabase/server";
import { planoAtivo } from "@/lib/cronograma/dados";
import { hoje } from "@/lib/cronograma/datas";

type Resultado = { ok: true; aviso?: string } | { ok: false; erro: string };

const SEM_LOGIN = { ok: false as const, erro: "Entre na sua conta para salvar." };
const FALHOU = { ok: false as const, erro: "Não foi possível salvar. Tente de novo." };

/**
 * Salva os pesos das matérias no % geral (profiles.subject_weights).
 * `null` volta ao padrão. Os valores não precisam somar 100: o painel normaliza.
 */
export async function salvarPesos(pesos: Record<string, number> | null): Promise<Resultado> {
  const usuario = await getUsuario();
  if (!usuario) return SEM_LOGIN;
  let valor: Record<string, number> | null = null;
  if (pesos) {
    valor = {};
    for (const m of MATERIAS) {
      const v = Number(pesos[m.slug]);
      if (!Number.isFinite(v) || v < 0 || v > 100) return { ok: false, erro: `Peso inválido em ${m.nome}.` };
      valor[m.slug] = Math.round(v);
    }
    if (Object.values(valor).every((v) => v === 0)) return { ok: false, erro: "Pelo menos uma matéria precisa de peso." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: usuario.id, subject_weights: valor }, { onConflict: "user_id" });
  if (error) return FALHOU;
  refresh();
  return { ok: true };
}

/**
 * Põe uma revisão da aula no cronograma de hoje (painel → "Para revisar").
 * O item fica preso no dia, então a reorganização automática não o remove.
 */
export async function agendarRevisao(aulaId: string): Promise<Resultado> {
  const aula = getAulaPorId(aulaId);
  if (!aula || aula.aula.tipo !== "conteudo") return { ok: false, erro: "Aula inválida." };
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const plano = await planoAtivo(supabase);
  if (!plano) return { ok: false, erro: "Monte um cronograma primeiro." };
  const dia = hoje();

  const { data: pendente } = await supabase
    .from("plan_items").select("id, day")
    .eq("plan_id", plano.id).eq("lesson_id", aulaId).eq("kind", "revisao").eq("done", false).gte("day", dia)
    .order("day").limit(1);
  if (pendente?.length) return { ok: true, aviso: pendente[0].day === dia ? "Já está no cronograma de hoje." : "Já há uma revisão marcada para esta aula." };

  const { data: ult } = await supabase
    .from("plan_items").select("ord").eq("plan_id", plano.id).eq("day", dia)
    .order("ord", { ascending: false }).limit(1);
  const ord = Math.min(32000, ((ult?.[0]?.ord as number | undefined) ?? -1) + 1);
  const { error } = await supabase.from("plan_items").insert({
    plan_id: plano.id, day: dia, ord, kind: "revisao", lesson_id: aulaId, minutes: 15, review_stage: 30, pinned: true,
  });
  if (error) return FALHOU;
  refresh();
  return { ok: true };
}
