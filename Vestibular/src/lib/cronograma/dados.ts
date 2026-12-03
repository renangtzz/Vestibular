import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAulaPorId, ROTULO_TIPO, type Nivel, type TipoAula } from "@/data/curriculo";
import type { ConfigPlano, EtapaRevisao, TipoItem } from "./gerador";
import { diaDoInstante, type Dia } from "./datas";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export interface Plano {
  id: string;
  config: ConfigPlano;
  reorganizadoEm: Dia | null;
}

export interface LinhaItem {
  id: string;
  day: Dia;
  ord: number;
  kind: TipoItem;
  lesson_id: string;
  minutes: number;
  done: boolean;
  done_at: string | null;
  review_stage: EtapaRevisao | null;
  pinned: boolean;
}

/** Item pronto para a tela. */
export interface ItemVisao {
  id: string;
  dia: Dia;
  tipo: TipoItem;
  etapa: EtapaRevisao | null;
  aulaId: string;
  titulo: string;
  rotulo: string;
  rotuloCurto: string;
  materia: string;
  materiaCurta: string;
  modulo: number;
  nivel: Nivel;
  href: string;
  minutos: number;
  feito: boolean;
  fixo: boolean;
}

const CURTO: Record<string, string> = { matematica: "Mat", fisica: "Fís", quimica: "Quí", portugues: "Port", historia: "Hist", geografia: "Geo" };
const ROTULO_CURTO: Record<TipoAula, string> = { conteudo: "Aula", exercicios: "Exercícios", revisao: "Revisão", simulado: "Simulado" };

const COLUNAS_ITEM = "id, day, ord, kind, lesson_id, minutes, done, done_at, review_stage, pinned";

export async function planoAtivo(supabase?: Cliente): Promise<Plano | null> {
  const sb = supabase ?? (await createClient());
  const { data } = await sb
    .from("study_plans")
    .select("id, start_date, target_date, weekdays, minutes_per_day, priorities, subjects, reorganized_on")
    .eq("active", true)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id as string,
    reorganizadoEm: (data.reorganized_on as Dia | null) ?? null,
    config: {
      inicio: data.start_date as Dia,
      alvo: (data.target_date as Dia | null) ?? null,
      diasSemana: (data.weekdays as number[]) ?? [],
      minutosPorDia: data.minutes_per_day as number,
      prioridades: (data.priorities as string[]) ?? [],
      materias: (data.subjects as string[]) ?? [],
    },
  };
}

/** Lê todas as linhas de uma consulta, de 1000 em 1000 (limite da API). */
export async function todasAsLinhas<T>(
  consulta: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const saida: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await consulta(de, de + 999);
    if (error) throw error;
    saida.push(...(data ?? []));
    if (!data || data.length < 1000) return saida;
  }
}

/** Aulas concluídas (lesson_progress) e o dia da conclusão. */
export async function aulasConcluidas(supabase?: Cliente): Promise<Map<string, Dia>> {
  const sb = supabase ?? (await createClient());
  const { data } = await sb.from("lesson_progress").select("lesson_id, completed_at, last_viewed_at").eq("status", "concluida");
  const mapa = new Map<string, Dia>();
  for (const l of data ?? []) {
    const quando = (l.completed_at as string | null) ?? (l.last_viewed_at as string);
    mapa.set(l.lesson_id as string, diaDoInstante(quando));
  }
  return mapa;
}

export async function itensEntre(planoId: string, de: Dia, ate: Dia): Promise<LinhaItem[]> {
  const supabase = await createClient();
  return todasAsLinhas<LinhaItem>((a, b) =>
    supabase
      .from("plan_items")
      .select(COLUNAS_ITEM)
      .eq("plan_id", planoId)
      .gte("day", de)
      .lte("day", ate)
      .order("day")
      .order("ord")
      .range(a, b) as unknown as PromiseLike<{ data: LinhaItem[] | null; error: unknown }>,
  );
}

/** Um item de aula conta como feito também quando a aula foi concluída pela página dela. */
export function paraVisao(l: LinhaItem, concluidas: Map<string, Dia>): ItemVisao | null {
  const a = getAulaPorId(l.lesson_id);
  if (!a) return null;
  const feito = l.done || (l.review_stage === null && concluidas.has(l.lesson_id));
  return {
    id: l.id,
    dia: l.day,
    tipo: l.kind,
    etapa: l.review_stage,
    aulaId: l.lesson_id,
    titulo: a.aula.titulo,
    rotulo: l.review_stage ? `Revisão de ${l.review_stage} dia${l.review_stage > 1 ? "s" : ""}` : ROTULO_TIPO[a.aula.tipo],
    rotuloCurto: l.review_stage ? `Revisão ${l.review_stage}d` : ROTULO_CURTO[a.aula.tipo],
    materia: a.materia.nome,
    materiaCurta: CURTO[a.materia.slug] ?? a.materia.nome,
    modulo: a.modulo.numero,
    nivel: a.modulo.nivel,
    href: a.href,
    minutos: l.minutes,
    feito,
    fixo: l.pinned,
  };
}

export interface ResumoPlano {
  aulasTotal: number;
  aulasFeitas: number;
  fim: Dia | null;
  atrasados: number;
}

export async function resumoDoPlano(planoId: string, hojeDia: Dia, concluidas: Map<string, Dia>): Promise<ResumoPlano> {
  const supabase = await createClient();
  const aulas = await todasAsLinhas<{ lesson_id: string; day: Dia; done: boolean }>((a, b) =>
    supabase
      .from("plan_items")
      .select("lesson_id, day, done")
      .eq("plan_id", planoId)
      .is("review_stage", null)
      .order("day")
      .range(a, b) as unknown as PromiseLike<{ data: { lesson_id: string; day: Dia; done: boolean }[] | null; error: unknown }>,
  );
  const atrasadosRev = await supabase
    .from("plan_items")
    .select("id", { count: "exact", head: true })
    .eq("plan_id", planoId)
    .eq("done", false)
    .not("review_stage", "is", null)
    .lt("day", hojeDia);
  const feita = (l: { lesson_id: string; done: boolean }) => l.done || concluidas.has(l.lesson_id);
  return {
    aulasTotal: aulas.length,
    aulasFeitas: aulas.filter(feita).length,
    fim: aulas.length ? aulas[aulas.length - 1].day : null,
    atrasados: aulas.filter((l) => !feita(l) && l.day < hojeDia).length + (atrasadosRev.count ?? 0),
  };
}
