"use server";

import { refresh } from "next/cache";
import { createClient, getUsuario } from "@/lib/supabase/server";
import {
  DIAS_SEM_REPETIR,
  SEGUNDOS_POR_QUESTAO_SIMULADO,
  estoqueDe,
  resolverConfig,
  type ConfigQuiz,
  type LinhaEstoque,
} from "@/lib/exercicios";
import { textoRico } from "@/lib/texto-rico";

type Falha = { ok: false; erro: string };
const SEM_LOGIN: Falha = { ok: false, erro: "Entre na sua conta para fazer exercícios." };

/** Sorteia as questões, cria a sessão e devolve o id para abrir o quiz. */
export async function iniciarQuiz(entrada: ConfigQuiz): Promise<{ ok: true; id: string; sorteadas: number } | Falha> {
  if (!(await getUsuario())) return SEM_LOGIN;
  let r: ReturnType<typeof resolverConfig>;
  try {
    r = resolverConfig(entrada);
  } catch (e) {
    return { ok: false, erro: (e as Error).message };
  }
  const { config, aulas, origem } = r;
  const supabase = await createClient();
  const { data: sorteio, error } = await supabase.rpc("sortear_questoes", {
    p_aulas: aulas,
    p_dificuldades: config.dificuldades.length ? config.dificuldades : null,
    p_assuntos: config.assuntos?.length ? config.assuntos : null,
    p_qtd: config.qtd,
    p_foco: config.foco ?? "novas",
    p_dias_sem_repetir: DIAS_SEM_REPETIR,
  });
  if (error) return { ok: false, erro: "Não foi possível sortear as questões. Tente de novo." };
  const ids = ((sorteio as { id: string }[]) ?? []).map((q) => q.id);
  if (ids.length === 0) {
    return {
      ok: false,
      erro:
        config.foco === "erros"
          ? "Você não tem questões erradas nessa escolha. Bom sinal!"
          : "Ainda não há questões para essa escolha. O banco de questões está sendo produzido; tente outras aulas ou dificuldades.",
    };
  }
  const { data: sessao, error: erroSessao } = await supabase
    .from("quiz_sessions")
    .insert({
      mode: config.modo,
      filters: config,
      lesson_id: origem,
      question_ids: ids,
      time_limit_s: config.modo === "simulado" ? ids.length * SEGUNDOS_POR_QUESTAO_SIMULADO : null,
    })
    .select("id")
    .single();
  if (erroSessao || !sessao) return { ok: false, erro: "Não foi possível criar a sessão. Tente de novo." };
  return { ok: true, id: sessao.id as string, sorteadas: ids.length };
}

export interface Correcao {
  correta: number;
  explicacao: string; // HTML
  acertou: boolean;
  finalizada: boolean;
}

/** Registra a resposta e devolve a correção. */
export async function responder(sessao: string, questao: string, escolha: number | null, segundos: number): Promise<({ ok: true } & Correcao) | Falha> {
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("responder_questao", {
    p_sessao: sessao,
    p_questao: questao,
    p_escolha: escolha,
    p_segundos: Math.max(0, Math.round(segundos)),
  });
  const linha = (data as { correta: number; explicacao: string; acertou: boolean; finalizada: boolean }[] | null)?.[0];
  if (error || !linha) return { ok: false, erro: error?.message.includes("encerrada") ? "Esta sessão já foi encerrada." : "Não foi possível salvar a resposta. Tente de novo." };
  return { ok: true, correta: linha.correta, explicacao: textoRico(linha.explicacao), acertou: linha.acertou, finalizada: linha.finalizada };
}

/** Encerra a sessão (tempo do simulado esgotado ou "terminar agora"). */
export async function finalizar(sessao: string): Promise<void> {
  if (!(await getUsuario())) return;
  const supabase = await createClient();
  await supabase.rpc("finalizar_quiz", { p_sessao: sessao });
  refresh();
}

/** Quantas questões há por aula, assunto e dificuldade (para o montador de listas). */
export async function estoque(prefixo: string): Promise<LinhaEstoque[]> {
  return estoqueDe(prefixo);
}

/** "Esta questão tem erro." Fica em question_reports para revisão manual. */
export async function reportarQuestao(questao: string, motivo: string): Promise<{ ok: true } | Falha> {
  if (!(await getUsuario())) return SEM_LOGIN;
  const supabase = await createClient();
  const { error } = await supabase.from("question_reports").insert({ question_id: questao, reason: motivo.slice(0, 1000) || null });
  return error ? { ok: false, erro: "Não foi possível enviar. Tente de novo." } : { ok: true };
}

