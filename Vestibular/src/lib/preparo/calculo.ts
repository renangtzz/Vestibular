/**
 * % de preparo: agregação pura (sem banco), usada pelo painel.
 *
 * O domínio de cada aula (0 a 100, já com esquecimento) vem da função SQL
 * `painel_preparo` (supabase/migrations/0007_preparo.sql). Aqui ficam:
 *  - % do módulo e % da matéria: média do domínio das aulas de CONTEÚDO
 *    (aulas de exercícios, revisão e simulado não têm questões próprias;
 *    as respostas delas contam nas aulas que cobrem);
 *  - % geral: média ponderada das matérias pelos pesos (padrão ou ajustados);
 *  - pontos fracos, aulas para revisar e aulas estudadas sem treino.
 */
import { MATERIAS, aulasDaMateria, getAulaPorId, type AulaCompleta, type Materia, type Nivel } from "@/data/curriculo";

export interface DominioAula {
  id: string;
  dominio: number;
  /** Acerto ponderado nas últimas 20 questões (null se ainda não respondeu). */
  acerto: number | null;
  respondidas: number;
  acertos: number;
  concluida: boolean;
  ultima: string;
  dias: number;
  /** 1 = sem esquecimento; até 0,5. */
  fator: number;
}

export interface SemanaBruta {
  fim: string;
  materias: Record<string, number>;
  respondidas: number;
  acertos: number;
}

export interface AssuntoBruto {
  aula: string;
  assunto: string;
  n: number;
  ok: number;
}

export interface DadosPreparo {
  aulas: DominioAula[];
  semanas: SemanaBruta[];
  assuntos: AssuntoBruto[];
  pesos: Record<string, number> | null;
}

export type Pesos = Record<string, number>;

export const PESOS_PADRAO: Pesos = Object.fromEntries(MATERIAS.map((m) => [m.slug, m.peso]));

/** Dias sem atividade a partir dos quais o domínio começa a cair (igual ao SQL). */
export const DIAS_ESQUECIMENTO = 30;

/**
 * Pesos que valem: os personalizados (quando há) completados com o padrão,
 * limitados a 0..100 e normalizados para somar 100.
 */
export function pesosEfetivos(personalizados: Record<string, unknown> | null | undefined): Pesos {
  const brutos: Pesos = {};
  for (const m of MATERIAS) {
    const v = Number(personalizados?.[m.slug]);
    brutos[m.slug] = personalizados && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : m.peso;
  }
  const soma = Object.values(brutos).reduce((s, v) => s + v, 0);
  if (soma <= 0) return { ...PESOS_PADRAO };
  return Object.fromEntries(Object.entries(brutos).map(([k, v]) => [k, (v / soma) * 100]));
}

export function pesosSaoPadrao(p: Pesos): boolean {
  return MATERIAS.every((m) => Math.abs((p[m.slug] ?? 0) - m.peso) < 0.05);
}

const media = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : 0);

export interface PreparoModulo {
  numero: number;
  titulo: string;
  nivel: Nivel;
  pct: number;
  /** Aulas de conteúdo com alguma atividade / total de aulas de conteúdo. */
  ativas: number;
  total: number;
}

export interface PreparoMateria {
  slug: string;
  nome: string;
  peso: number;
  pct: number;
  modulos: PreparoModulo[];
  aulasConteudo: number;
}

export interface PontoFraco {
  aula: AulaCompleta;
  dominio: number;
  acerto: number;
  respondidas: number;
}

export interface AssuntoFraco {
  aula: AulaCompleta;
  assunto: string;
  n: number;
  ok: number;
  taxa: number;
}

export interface ParaRevisar {
  aula: AulaCompleta;
  dominio: number;
  dias: number;
  fator: number;
}

export interface PontoEvolucao {
  fim: string;
  geral: number;
  materias: Record<string, number>;
  respondidas: number;
  acertos: number;
}

export interface Preparo {
  geral: number;
  pesos: Pesos;
  pesosPadrao: boolean;
  materias: PreparoMateria[];
  evolucao: PontoEvolucao[];
  fracos: PontoFraco[];
  assuntosFracos: AssuntoFraco[];
  revisar: ParaRevisar[];
  semTreino: AulaCompleta[];
  respondidasTotal: number;
  /** Há qualquer atividade registrada (exercício, aula concluída ou visitada). */
  temDados: boolean;
}

function geralPonderado(porMateria: Record<string, number>, pesos: Pesos) {
  return MATERIAS.reduce((s, m) => s + ((porMateria[m.slug] ?? 0) * (pesos[m.slug] ?? 0)) / 100, 0);
}

function conteudoDa(m: Materia) {
  return aulasDaMateria(m).filter((a) => a.aula.tipo === "conteudo");
}

export function calcularPreparo(dados: DadosPreparo, limite = 6): Preparo {
  const pesos = pesosEfetivos(dados.pesos);
  const porAula = new Map(dados.aulas.map((a) => [a.id, a]));

  const materias: PreparoMateria[] = MATERIAS.map((m) => {
    const conteudo = conteudoDa(m);
    const modulos: PreparoModulo[] = m.modulos.map((mod) => {
      const aulas = conteudo.filter((a) => a.modulo.numero === mod.numero);
      return {
        numero: mod.numero,
        titulo: mod.titulo,
        nivel: mod.nivel,
        pct: media(aulas.map((a) => porAula.get(a.id)?.dominio ?? 0)),
        ativas: aulas.filter((a) => porAula.has(a.id)).length,
        total: aulas.length,
      };
    });
    return {
      slug: m.slug,
      nome: m.nome,
      peso: pesos[m.slug],
      pct: media(conteudo.map((a) => porAula.get(a.id)?.dominio ?? 0)),
      modulos,
      aulasConteudo: conteudo.length,
    };
  });

  const geral = geralPonderado(Object.fromEntries(materias.map((m) => [m.slug, m.pct])), pesos);

  const evolucao = dados.semanas.map((s) => ({
    fim: s.fim,
    geral: geralPonderado(s.materias, pesos),
    materias: s.materias,
    respondidas: s.respondidas,
    acertos: s.acertos,
  }));
  // O último ponto é "agora": usa o valor exato calculado acima.
  if (evolucao.length) evolucao[evolucao.length - 1].geral = geral;

  const comAula = <T extends { id: string }>(xs: T[]) =>
    xs.flatMap((x) => {
      const aula = getAulaPorId(x.id);
      return aula ? [{ x, aula }] : [];
    });

  const fracos = comAula(dados.aulas)
    .filter(({ x }) => x.respondidas >= 3 && x.acerto !== null && x.acerto < 70)
    .sort((a, b) => (a.x.acerto ?? 0) - (b.x.acerto ?? 0) || b.x.respondidas - a.x.respondidas)
    .slice(0, limite)
    .map(({ x, aula }) => ({ aula, dominio: x.dominio, acerto: x.acerto ?? 0, respondidas: x.respondidas }));

  const assuntosFracos = dados.assuntos
    .filter((s) => s.n >= 2 && s.ok / s.n < 0.6)
    .flatMap((s) => {
      const aula = getAulaPorId(s.aula);
      return aula ? [{ aula, assunto: s.assunto, n: s.n, ok: s.ok, taxa: (s.ok / s.n) * 100 }] : [];
    })
    .sort((a, b) => a.taxa - b.taxa || b.n - a.n)
    .slice(0, limite);

  const revisar = comAula(dados.aulas)
    .filter(({ x }) => x.dias > DIAS_ESQUECIMENTO && x.dominio > 0 && (x.respondidas > 0 || x.concluida))
    .sort((a, b) => b.x.dias - a.x.dias)
    .slice(0, limite)
    .map(({ x, aula }) => ({ aula, dominio: x.dominio, dias: x.dias, fator: x.fator }));

  const semTreino = comAula(dados.aulas)
    .filter(({ x }) => x.concluida && x.respondidas === 0 && x.dias <= DIAS_ESQUECIMENTO)
    .sort((a, b) => b.x.ultima.localeCompare(a.x.ultima))
    .slice(0, limite)
    .map(({ aula }) => aula);

  return {
    geral,
    pesos,
    pesosPadrao: pesosSaoPadrao(pesos),
    materias,
    evolucao,
    fracos,
    assuntosFracos,
    revisar,
    semTreino,
    respondidasTotal: dados.aulas.reduce((s, a) => s + a.respondidas, 0),
    temDados: dados.aulas.length > 0,
  };
}

export const DADOS_VAZIOS: DadosPreparo = { aulas: [], semanas: [], assuntos: [], pesos: null };
