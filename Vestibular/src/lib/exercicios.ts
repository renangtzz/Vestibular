import "server-only";
import { aulasCobertas, getAulaPorId, type TipoAula } from "@/data/curriculo";
import { createClient, getUsuario } from "@/lib/supabase/server";
import { linhaRica, textoRico } from "@/lib/texto-rico";

export type Dificuldade = "facil" | "medio" | "dificil";
export type ModoQuiz = "aula" | "assunto" | "lista" | "revisao" | "simulado";
/** novas: evita repetir o que viu há pouco · misto: erros primeiro · erros: só o que errou. */
export type Foco = "novas" | "misto" | "erros";

export const DIFICULDADES: Dificuldade[] = ["facil", "medio", "dificil"];
export const ROTULO_DIFICULDADE: Record<Dificuldade, string> = { facil: "Fácil", medio: "Médio", dificil: "Difícil" };
export const ROTULO_MODO: Record<ModoQuiz, string> = {
  aula: "Exercícios da aula",
  assunto: "Lista personalizada",
  lista: "Lista de exercícios",
  revisao: "Revisão",
  simulado: "Simulado",
};

/** Não repetir uma questão vista nos últimos N dias (se houver outras). */
export const DIAS_SEM_REPETIR = 7;
/** Tempo do simulado por questão, como na prova da UFRGS (cerca de 3 min). */
export const SEGUNDOS_POR_QUESTAO_SIMULADO = 180;
export const MAX_QUESTOES = 60;

/** O que o usuário pediu. Fica salvo em quiz_sessions.filters para "refazer". */
export interface ConfigQuiz {
  modo: ModoQuiz;
  /** modo "aula": a aula de conteúdo; "lista" | "revisao" | "simulado": a aula-atividade. */
  aula?: string;
  /** modo "assunto": as aulas escolhidas. */
  aulas?: string[];
  dificuldades: Dificuldade[];
  assuntos?: string[];
  qtd: number;
  foco?: Foco;
}

const MODO_DA_ATIVIDADE: Partial<Record<TipoAula, ModoQuiz>> = { exercicios: "lista", revisao: "revisao", simulado: "simulado" };

/** Normaliza o pedido e descobre de quais aulas sortear. Lança Error com mensagem para o usuário. */
export function resolverConfig(entrada: ConfigQuiz): { config: ConfigQuiz; aulas: string[]; origem: string | null } {
  const dificuldades = [...new Set((entrada.dificuldades ?? []).filter((d) => DIFICULDADES.includes(d)))];
  const qtd = Math.max(1, Math.min(MAX_QUESTOES, Math.round(Number(entrada.qtd) || 10)));
  const foco: Foco = entrada.foco === "erros" || entrada.foco === "misto" ? entrada.foco : "novas";
  const assuntos = (entrada.assuntos ?? []).filter((a) => typeof a === "string" && a.length < 200).slice(0, 100);

  if (entrada.modo === "assunto") {
    const aulas = [...new Set(entrada.aulas ?? [])].filter((id) => getAulaPorId(id)?.aula.tipo === "conteudo").slice(0, 200);
    if (aulas.length === 0) throw new Error("Escolha pelo menos uma aula.");
    return { config: { modo: "assunto", aulas, dificuldades, assuntos, qtd, foco }, aulas, origem: null };
  }

  const aula = entrada.aula ? getAulaPorId(entrada.aula) : null;
  if (!aula) throw new Error("Aula inexistente.");
  if (entrada.modo === "aula") {
    if (aula.aula.tipo !== "conteudo") throw new Error("Esta aula é uma atividade.");
    return { config: { modo: "aula", aula: aula.id, dificuldades, assuntos, qtd, foco }, aulas: [aula.id], origem: aula.id };
  }
  const modo = MODO_DA_ATIVIDADE[aula.aula.tipo];
  if (!modo) throw new Error("Esta aula não é uma atividade.");
  // Revisão começa pelo que você errou; simulado mistura as três dificuldades.
  const focoModo: Foco = modo === "revisao" ? (foco === "erros" ? "erros" : "misto") : foco;
  return {
    config: { modo, aula: aula.id, dificuldades: modo === "simulado" ? [] : dificuldades, assuntos: [], qtd, foco: focoModo },
    aulas: aulasCobertas(aula).map((a) => a.id),
    origem: aula.id,
  };
}

// ---------------------------------------------------------------------
// Leitura para as páginas
// ---------------------------------------------------------------------

export interface QuestaoTela {
  id: string;
  aula: string;
  aulaTitulo: string;
  aulaHref: string;
  assunto: string | null;
  dificuldade: Dificuldade;
  enunciado: string; // HTML
  alternativas: string[]; // HTML
  imagem: string | null;
}

export interface Sessao {
  id: string;
  modo: ModoQuiz;
  config: ConfigQuiz;
  origem: string | null;
  iniciadaEm: string;
  finalizadaEm: string | null;
  tempoLimite: number | null;
  total: number;
  acertos: number;
  questoes: QuestaoTela[];
  /** id da questão → alternativa escolhida (já respondidas nesta sessão). */
  respondidas: Record<string, number | null>;
}

function paraTela(q: Record<string, unknown>): QuestaoTela {
  const aula = getAulaPorId(q.lesson_id as string);
  return {
    id: q.id as string,
    aula: q.lesson_id as string,
    aulaTitulo: aula?.aula.titulo ?? (q.lesson_id as string),
    aulaHref: aula?.href ?? "/materias",
    assunto: (q.topic as string | null) ?? null,
    dificuldade: q.difficulty as Dificuldade,
    enunciado: textoRico(q.statement as string),
    alternativas: ((q.options as string[]) ?? []).map(linhaRica),
    imagem: (q.image_url as string | null) ?? null,
  };
}

export async function carregarSessao(id: string): Promise<Sessao | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await getUsuario())) return null;
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("quiz_sessions")
    .select("id, mode, filters, lesson_id, started_at, finished_at, time_limit_s, total, correct, question_ids")
    .eq("id", id)
    .maybeSingle();
  if (!s) return null;
  const ids = (s.question_ids as string[]) ?? [];
  const [{ data: qs }, { data: tentativas }] = await Promise.all([
    supabase.from("questions").select("id, lesson_id, topic, difficulty, statement, options, image_url").in("id", ids),
    supabase.from("attempts").select("question_id, chosen_index").eq("session_id", id),
  ]);
  const porId = new Map((qs ?? []).map((q) => [q.id as string, q]));
  return {
    id: s.id as string,
    modo: s.mode as ModoQuiz,
    config: s.filters as ConfigQuiz,
    origem: (s.lesson_id as string | null) ?? null,
    iniciadaEm: s.started_at as string,
    finalizadaEm: (s.finished_at as string | null) ?? null,
    tempoLimite: (s.time_limit_s as number | null) ?? null,
    total: s.total as number,
    acertos: s.correct as number,
    questoes: ids.filter((q) => porId.has(q)).map((q) => paraTela(porId.get(q)!)),
    respondidas: Object.fromEntries((tentativas ?? []).map((t) => [t.question_id as string, (t.chosen_index as number | null) ?? null])),
  };
}

export interface ItemCorrecao {
  id: string;
  correta: number;
  explicacao: string; // HTML
  escolha: number | null;
  acertou: boolean | null; // null = não respondida
}

export async function correcaoDaSessao(id: string): Promise<Map<string, ItemCorrecao>> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("correcao_quiz", { p_sessao: id });
  return new Map(
    ((data as Record<string, unknown>[]) ?? []).map((r) => [
      r.id as string,
      {
        id: r.id as string,
        correta: r.correta as number,
        explicacao: textoRico(r.explicacao as string),
        escolha: (r.escolha as number | null) ?? null,
        acertou: (r.acertou as boolean | null) ?? null,
      },
    ]),
  );
}

export interface ResumoSessao {
  id: string;
  modo: ModoQuiz;
  titulo: string;
  materia: string | null;
  iniciadaEm: string;
  finalizada: boolean;
  total: number;
  acertos: number;
  planejadas: number;
}

/** Últimas sessões, para o histórico. */
export async function historico(limite = 15): Promise<ResumoSessao[]> {
  if (!(await getUsuario())) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("quiz_sessions")
    .select("id, mode, filters, lesson_id, started_at, finished_at, total, correct, question_ids")
    .order("started_at", { ascending: false })
    .limit(limite);
  return (data ?? []).map((s) => {
    const origem = s.lesson_id ? getAulaPorId(s.lesson_id as string) : null;
    const aulas = ((s.filters as ConfigQuiz)?.aulas ?? []).map((a) => getAulaPorId(a)).filter(Boolean);
    const materia = origem?.materia.nome ?? aulas[0]?.materia.nome ?? null;
    const titulo = origem
      ? origem.aula.titulo === "Exercícios" || origem.aula.titulo === "Revisão" || origem.aula.titulo === "Simulado"
        ? `${origem.aula.titulo} · Módulo ${origem.modulo.numero}`
        : origem.aula.titulo
      : aulas.length === 1
        ? aulas[0]!.aula.titulo
        : `${aulas.length} aulas`;
    return {
      id: s.id as string,
      modo: s.mode as ModoQuiz,
      titulo,
      materia,
      iniciadaEm: s.started_at as string,
      finalizada: Boolean(s.finished_at),
      total: s.total as number,
      acertos: s.correct as number,
      planejadas: ((s.question_ids as string[]) ?? []).length,
    };
  });
}

export interface LinhaEstoque {
  aula: string;
  assunto: string | null;
  dificuldade: Dificuldade;
  total: number;
  vistas: number;
  erradas: number;
}

export async function estoqueDe(prefixo: string): Promise<LinhaEstoque[]> {
  if (!/^[a-z]+(-m\d{2}(-a\d{2})?)?-?$/.test(prefixo) || !(await getUsuario())) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("estoque_questoes", { p_prefixo: prefixo });
  return (data as LinhaEstoque[]) ?? [];
}
