/**
 * Gerador do cronograma. Função pura (sem banco), usada no servidor para
 * gravar o plano e no navegador para a prévia do assistente.
 *
 * Regras:
 * - Cada matéria segue a ordem do currículo, pulando as aulas já concluídas.
 * - As matérias são intercaladas: nunca a mesma duas vezes seguidas no dia
 *   quando há outra disponível. O ritmo de cada matéria é proporcional ao
 *   que falta nela, então todas terminam juntas; as prioritárias andam no
 *   dobro do ritmo e terminam antes.
 * - Cada aula de conteúdo ganha revisões 1, 7 e 30 dias depois. Revisões
 *   vêm primeiro no dia e usam no máximo metade do tempo; o resto passa para
 *   o próximo dia de estudo.
 * - Itens fixos (arrastados à mão) ficam onde estão e ocupam o tempo do dia.
 */
import { MATERIAS, aulasDaMateria, type AulaCompleta, type TipoAula } from "@/data/curriculo";
import { diaDaSemana, diferencaDias, somarDias, type Dia } from "./datas";

export type TipoItem = "aula" | "revisao" | "exercicios" | "simulado";
export type EtapaRevisao = 1 | 7 | 30;
export const ETAPAS_REVISAO: EtapaRevisao[] = [1, 7, 30];

/** Minutos de cada tipo de item. */
export const DURACAO: Record<TipoAula, number> & { revisao1: number; revisao7: number; revisao30: number } = {
  conteudo: 40,
  exercicios: 30,
  revisao: 30,
  simulado: 60,
  revisao1: 10,
  revisao7: 10,
  revisao30: 15,
};

export function duracaoRevisao(e: EtapaRevisao) {
  return e === 1 ? DURACAO.revisao1 : e === 7 ? DURACAO.revisao7 : DURACAO.revisao30;
}

export const TIPO_ITEM: Record<TipoAula, TipoItem> = {
  conteudo: "aula",
  exercicios: "exercicios",
  revisao: "revisao",
  simulado: "simulado",
};

export interface ConfigPlano {
  /** Primeiro dia do plano. */
  inicio: Dia;
  /** Dias da semana com estudo (0 = domingo). */
  diasSemana: number[];
  minutosPorDia: number;
  /** Data-alvo (início das aulas na UFRGS), opcional. */
  alvo: Dia | null;
  /** Matérias incluídas (slugs). */
  materias: string[];
  /** Matérias prioritárias (slugs), andam no dobro do ritmo. */
  prioridades: string[];
}

export interface ItemPlano {
  dia: Dia;
  ordem: number;
  tipo: TipoItem;
  aulaId: string;
  minutos: number;
  /** 1, 7 ou 30 para revisão espaçada; null para aula/atividade. */
  etapaRevisao: EtapaRevisao | null;
  fixo: boolean;
}

export interface EntradaGerador {
  config: ConfigPlano;
  /** O plano começa em max(config.inicio, hoje). */
  hoje: Dia;
  /** Aulas já concluídas e o dia da conclusão. */
  concluidas: Map<string, Dia>;
  /** Revisões já feitas, no formato `${aulaId}:${etapa}`. */
  revisoesFeitas?: Set<string>;
  /** Itens arrastados à mão (dia >= hoje, ainda não feitos): ficam onde estão. */
  fixos?: ItemPlano[];
}

export interface ResultadoGerador {
  itens: ItemPlano[];
  inicio: Dia;
  /** Último dia com aula nova (null se não sobrou aula). */
  fim: Dia | null;
  /** Último dia com aula nova de cada matéria. */
  fimPorMateria: Record<string, Dia>;
  aulasAgendadas: number;
  aulasNoPrazo: number;
  /** Minutos/dia necessários para acabar até o alvo (só quando o alvo não é cumprido). */
  minutosNecessarios: number | null;
  diasDeEstudo: number;
}

/** Revisões atrasadas além disto são descartadas (fica só a de 30 dias). */
const TOLERANCIA_ATRASO = 7;
/** Menor tempo por dia aceito (a aula mais longa de conteúdo tem 40 min). */
export const MINUTOS_MIN = 45;
const LIMITE_DIAS = 365 * 4;
const FRACAO_REVISAO = 0.5;

const chave = (aula: string, e: EtapaRevisao) => `${aula}:${e}`;

interface Pendente { aulaId: string; etapa: EtapaRevisao; desde: Dia }

export function gerarCronograma(entrada: EntradaGerador): ResultadoGerador {
  const { config, concluidas } = entrada;
  const feitas = entrada.revisoesFeitas ?? new Set<string>();
  const fixos = entrada.fixos ?? [];
  const diasSemana = new Set(config.diasSemana.filter((d) => d >= 0 && d <= 6));
  const cap = Math.max(MINUTOS_MIN, Math.round(config.minutosPorDia));
  const inicio = config.inicio > entrada.hoje ? config.inicio : entrada.hoje;

  const fixoPorDia = new Map<Dia, ItemPlano[]>();
  const aulasFixas = new Set<string>();
  const revisoesFixas = new Set<string>();
  for (const f of fixos) {
    const l = fixoPorDia.get(f.dia) ?? [];
    l.push(f);
    fixoPorDia.set(f.dia, l);
    if (f.etapaRevisao) revisoesFixas.add(chave(f.aulaId, f.etapaRevisao));
    else aulasFixas.add(f.aulaId);
  }

  // Revisões ainda devidas: vencimento -> pendentes.
  const revisoes: Pendente[] = [];
  const agendarRevisoes = (aulaId: string, dia: Dia, atrasoPermitido: boolean) => {
    const devidas = ETAPAS_REVISAO.filter((e) => !feitas.has(chave(aulaId, e)) && !revisoesFixas.has(chave(aulaId, e)));
    if (!devidas.length) return;
    if (!atrasoPermitido) {
      for (const e of devidas) revisoes.push({ aulaId, etapa: e, desde: somarDias(dia, e) });
      return;
    }
    const emDia = devidas.filter((e) => diferencaDias(somarDias(dia, e), inicio) <= TOLERANCIA_ATRASO);
    if (emDia.length) for (const e of emDia) revisoes.push({ aulaId, etapa: e, desde: somarDias(dia, e) });
    else revisoes.push({ aulaId, etapa: 30, desde: inicio }); // tudo muito atrasado: uma revisão geral
  };
  for (const [aulaId, dia] of concluidas) {
    if (getConteudo(aulaId)) agendarRevisoes(aulaId, dia, true);
  }
  for (const f of fixos) if (!f.etapaRevisao && getConteudo(f.aulaId)) agendarRevisoes(f.aulaId, f.dia, false);

  // Filas por matéria.
  const prioridades = new Set(config.prioridades);
  const filas = MATERIAS.filter((m) => config.materias.includes(m.slug)).map((m) => {
    const aulas = aulasDaMateria(m).filter((a) => !concluidas.has(a.id) && !aulasFixas.has(a.id));
    const minutos = aulas.reduce((s, a) => s + DURACAO[a.aula.tipo], 0);
    return { slug: m.slug, aulas, pos: 0, ritmo: Math.max(1, minutos) * (prioridades.has(m.slug) ? 2 : 1), passo: 0 };
  });
  const aulasAgendadas = filas.reduce((s, f) => s + f.aulas.length, 0);

  const itens: ItemPlano[] = [];
  let fim: Dia | null = null;
  const fimPorMateria: Record<string, Dia> = {};
  let aulasNoPrazo = 0;
  let diasDeEstudo = 0;
  const restantes = () => filas.some((f) => f.pos < f.aulas.length);

  if (diasSemana.size > 0) {
    for (let n = 0, dia = inicio; n < LIMITE_DIAS && (restantes() || revisoes.length); n++, dia = somarDias(dia, 1)) {
      const doDia: ItemPlano[] = [];
      let usado = 0;
      for (const f of fixoPorDia.get(dia) ?? []) {
        doDia.push({ ...f, ordem: doDia.length });
        usado += f.minutos;
      }
      if (!diasSemana.has(diaDaSemana(dia))) {
        itens.push(...doDia);
        continue;
      }
      diasDeEstudo++;

      // 1) Revisões vencidas, as mais antigas primeiro, até metade do dia.
      revisoes.sort((a, b) => (a.desde < b.desde ? -1 : a.desde > b.desde ? 1 : a.etapa - b.etapa));
      const limiteRev = Math.max(DURACAO.revisao30, cap * FRACAO_REVISAO);
      let usadoRev = 0;
      for (let i = 0; i < revisoes.length; ) {
        const r = revisoes[i];
        if (r.desde > dia) break;
        const min = duracaoRevisao(r.etapa);
        if (usadoRev + min > limiteRev) break;
        // Muito atrasada e com uma revisão posterior da mesma aula já pendente: a posterior cobre esta.
        if (r.etapa !== 30 && diferencaDias(r.desde, dia) > Math.max(2, r.etapa) && revisoes.some((x) => x.aulaId === r.aulaId && x.etapa > r.etapa)) {
          revisoes.splice(i, 1);
          continue;
        }
        doDia.push({ dia, ordem: doDia.length, tipo: "revisao", aulaId: r.aulaId, minutos: min, etapaRevisao: r.etapa, fixo: false });
        usado += min;
        usadoRev += min;
        revisoes.splice(i, 1);
      }

      // 2) Aulas novas, intercalando as matérias.
      let ultima: string | null = null;
      let novas = 0;
      while (restantes()) {
        const abertas = filas.filter((f) => f.pos < f.aulas.length);
        const candidatas = abertas.length > 1 ? abertas.filter((f) => f.slug !== ultima) : abertas;
        const f = candidatas.reduce((a, b) => (b.passo < a.passo ? b : a));
        const aula = f.aulas[f.pos];
        const min = DURACAO[aula.aula.tipo];
        // Passar do tempo do dia só para garantir uma aula nova quando as revisões ocuparam no máximo metade.
        if (usado + min > cap && !(novas === 0 && usado <= cap * FRACAO_REVISAO)) break;
        doDia.push({ dia, ordem: doDia.length, tipo: TIPO_ITEM[aula.aula.tipo], aulaId: aula.id, minutos: min, etapaRevisao: null, fixo: false });
        usado += min;
        novas++;
        f.pos++;
        f.passo += min / f.ritmo;
        ultima = f.slug;
        fim = dia;
        fimPorMateria[f.slug] = dia;
        if (!config.alvo || dia <= config.alvo) aulasNoPrazo++;
        if (aula.aula.tipo === "conteudo") agendarRevisoes(aula.id, dia, false);
      }
      itens.push(...doDia);
    }
  }
  // Fixos depois do último dia gerado.
  const ultimoDia = itens.length ? itens[itens.length - 1].dia : inicio;
  for (const [dia, l] of fixoPorDia) if (dia > ultimoDia) itens.push(...l);

  let minutosNecessarios: number | null = null;
  if (config.alvo && fim && fim > config.alvo && diasSemana.size) {
    let dias = 0;
    for (let d = inicio; d <= config.alvo; d = somarDias(d, 1)) if (diasSemana.has(diaDaSemana(d))) dias++;
    const total = itens.reduce((s, i) => s + i.minutos, 0);
    minutosNecessarios = dias ? Math.ceil(total / dias / 15) * 15 : null;
  }

  return { itens, inicio, fim, fimPorMateria, aulasAgendadas, aulasNoPrazo, minutosNecessarios, diasDeEstudo };
}

const CACHE = new Map<string, AulaCompleta>();
function getConteudo(id: string): AulaCompleta | null {
  if (!CACHE.size) for (const m of MATERIAS) for (const a of aulasDaMateria(m)) CACHE.set(a.id, a);
  const a = CACHE.get(id);
  return a && a.aula.tipo === "conteudo" ? a : null;
}

/** Sugestão inicial do assistente: dias úteis, 2 h por dia, Matemática e Física como prioridade. */
export function configPadrao(hojeDia: Dia, alvo: Dia | null): ConfigPlano {
  return {
    inicio: hojeDia,
    diasSemana: [1, 2, 3, 4, 5],
    minutosPorDia: 120,
    alvo: alvo && alvo > hojeDia ? alvo : null,
    materias: MATERIAS.map((m) => m.slug),
    prioridades: ["matematica", "fisica"],
  };
}
