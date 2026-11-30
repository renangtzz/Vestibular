/**
 * Currículo do site: matérias, módulos e as 940 aulas.
 *
 * Este arquivo é a fonte única do currículo. O banco (tabelas subjects,
 * modules e lessons) é preenchido a partir dele com `npm run gerar-seed`,
 * que gera supabase/migrations/0002_seed_curriculo.sql.
 *
 * Os títulos das aulas ficam em src/data/aulas/<materia>.ts. O tipo de cada
 * aula sai do título: começa com "Exercícios", "Revisão" ou "Simulado" →
 * atividade automática (motor de exercícios, etapa 4); o resto é aula de
 * conteúdo (texto em content/<materia>/mNN/aNN.mdx, etapa 7).
 */
import { AULAS_MATEMATICA } from "./aulas/matematica";
import { AULAS_FISICA } from "./aulas/fisica";
import { AULAS_QUIMICA } from "./aulas/quimica";
import { AULAS_PORTUGUES } from "./aulas/portugues";
import { AULAS_HISTORIA } from "./aulas/historia";
import { AULAS_GEOGRAFIA } from "./aulas/geografia";

export type Nivel = 1 | 2 | 3;

export type TipoAula = "conteudo" | "exercicios" | "revisao" | "simulado";

export interface Aula {
  /** Número da aula dentro do módulo (1 a 10). */
  numero: number;
  titulo: string;
  tipo: TipoAula;
}

export interface Modulo {
  numero: number;
  titulo: string;
  nivel: Nivel;
  aulas: Aula[];
}

export interface Materia {
  slug: string;
  nome: string;
  /** Peso no % geral de preparo (soma 100). */
  peso: number;
  /** Nome de cada nível, na ordem 1, 2, 3. */
  niveis: [string, string, string];
  modulos: Modulo[];
}

export const AULAS_POR_MODULO = 10;

/** Tipo da aula a partir do título. */
export function tipoDaAula(titulo: string): TipoAula {
  if (/^Exercícios/i.test(titulo)) return "exercicios";
  if (/^Revisão/i.test(titulo)) return "revisao";
  if (/^Simulado/i.test(titulo)) return "simulado";
  return "conteudo";
}

function mods(nivelAte: [number, number], titulos: string[], aulas: string[][]): Modulo[] {
  const [fimN1, fimN2] = nivelAte;
  if (aulas.length !== titulos.length) {
    throw new Error(`Currículo: ${titulos.length} módulos mas ${aulas.length} listas de aulas (${titulos[0]}).`);
  }
  return titulos.map((titulo, i) => {
    const numero = i + 1;
    const nivel: Nivel = numero <= fimN1 ? 1 : numero <= fimN2 ? 2 : 3;
    if (aulas[i].length !== AULAS_POR_MODULO) {
      throw new Error(`Currículo: o módulo "${titulo}" tem ${aulas[i].length} aulas, e não ${AULAS_POR_MODULO}.`);
    }
    return {
      numero,
      titulo,
      nivel,
      aulas: aulas[i].map((t, j) => ({ numero: j + 1, titulo: t, tipo: tipoDaAula(t) })),
    };
  });
}

export const MATERIAS: Materia[] = [
  {
    slug: "matematica",
    nome: "Matemática",
    peso: 35,
    niveis: [
      "Fundamentos absolutos",
      "Matemática intermediária e avançada",
      "Preparação matemática universitária",
    ],
    modulos: mods([4, 10], [
      "Aritmética fundamental",
      "Frações, decimais e proporcionalidade",
      "Números e operações avançadas",
      "Álgebra fundamental",
      "Equações, inequações e sistemas",
      "Funções e gráficos",
      "Geometria plana",
      "Geometria espacial",
      "Trigonometria completa",
      "Geometria analítica e vetores",
      "Matrizes e álgebra linear",
      "Sequências, combinatória e estatística",
      "Funções avançadas",
      "Pré-cálculo e limites",
      "Cálculo diferencial",
      "Cálculo integral e aplicações",
    ], AULAS_MATEMATICA),
  },
  {
    slug: "fisica",
    nome: "Física",
    peso: 30,
    niveis: [
      "Fundamentos absolutos",
      "Física intermediária e avançada",
      "Domínio universitário",
    ],
    modulos: mods([4, 10], [
      "Introdução à Física e Matemática aplicada",
      "Cinemática: estudo dos movimentos",
      "Dinâmica: forças e leis de Newton",
      "Trabalho, energia e quantidade de movimento",
      "Estática, gravitação e mecânica avançada",
      "Hidrostática e hidrodinâmica",
      "Termologia e calorimetria",
      "Termodinâmica e gases",
      "Ondulatória e acústica",
      "Óptica geométrica e física",
      "Eletrostática",
      "Eletrodinâmica e circuitos elétricos",
      "Magnetismo e eletromagnetismo",
      "Física moderna",
      "Física integrada e preparação UFRGS/ENEM",
    ], AULAS_FISICA),
  },
  {
    slug: "quimica",
    nome: "Química",
    peso: 15,
    niveis: [
      "Fundamentos absolutos",
      "Química intermediária e avançada",
      "Domínio avançado e universitário",
    ],
    modulos: mods([6, 12], [
      "Introdução à Química e matéria",
      "Estrutura atômica",
      "Tabela periódica e ligações",
      "Funções inorgânicas",
      "Reações químicas",
      "Soluções e propriedades",
      "Gases",
      "Termoquímica",
      "Cinética química",
      "Equilíbrio químico",
      "Eletroquímica",
      "Química orgânica I",
      "Química orgânica II",
      "Físico-química",
      "Química ambiental",
      "Materiais e construção",
      "Química nuclear",
      "Preparação UFRGS/ENEM",
    ], AULAS_QUIMICA),
  },
  {
    slug: "portugues",
    nome: "Português",
    peso: 10,
    niveis: ["Fundamentos", "Ensino médio", "Domínio"],
    modulos: mods([4, 10], [
      "Fonética, fonologia, ortografia e acentuação",
      "Estrutura e formação de palavras; substantivo, adjetivo, artigo e numeral",
      "Pronomes e verbos (tempos, modos e vozes)",
      "Advérbio, preposição, conjunção e interjeição",
      "Sintaxe do período simples",
      "Sintaxe do período composto",
      "Concordância, regência e crase",
      "Pontuação e colocação pronominal",
      "Semântica, figuras e funções da linguagem",
      "Interpretação de texto, gêneros e tipos textuais",
      "Coesão, coerência e argumentação",
      "Redação dissertativa no modelo UFRGS",
      "Literatura I: do Trovadorismo ao Arcadismo",
      "Literatura II: do Romantismo ao Pré-Modernismo",
      "Literatura III: Modernismo, literatura contemporânea e leituras obrigatórias",
    ], AULAS_PORTUGUES),
  },
  {
    slug: "historia",
    nome: "História",
    peso: 5,
    niveis: ["Fundamentos", "Ensino médio", "Domínio"],
    modulos: mods([4, 10], [
      "Tempo histórico, fontes e Pré-História",
      "Antiguidade Oriental",
      "Grécia e Roma",
      "Idade Média",
      "Renascimento, Reformas e Absolutismo",
      "Expansão marítima e América pré-colombiana",
      "Brasil Colônia",
      "Iluminismo, Revolução Industrial, Revolução Francesa e Napoleão",
      "Século XIX: independências, liberalismo, nacionalismo e imperialismo",
      "Brasil Império e Revolução Farroupilha",
      "Primeira República, Primeira Guerra e Revolução Russa",
      "Crise de 1929, totalitarismos e Segunda Guerra",
      "Era Vargas e República de 1946 a 1964",
      "Guerra Fria, descolonização e Ditadura Militar",
      "Mundo contemporâneo, Nova República e História do RS",
    ], AULAS_HISTORIA),
  },
  {
    slug: "geografia",
    nome: "Geografia",
    peso: 5,
    niveis: ["Fundamentos", "Ensino médio", "Domínio"],
    modulos: mods([4, 10], [
      "Cartografia: coordenadas, escalas, projeções e fusos",
      "Estrutura da Terra, placas tectônicas e relevo",
      "Clima e fenômenos atmosféricos",
      "Hidrografia e recursos hídricos",
      "Solos, vegetação e biomas",
      "Questões ambientais e acordos internacionais",
      "População e demografia",
      "Urbanização",
      "Espaço agrário e agropecuária",
      "Indústria e energia",
      "Transportes, comunicações e globalização",
      "Geopolítica e conflitos mundiais",
      "Blocos econômicos e economia mundial",
      "Regiões do Brasil e Geografia do Rio Grande do Sul",
      "Geografia integrada e preparação UFRGS",
    ], AULAS_GEOGRAFIA),
  },
];

export function getMateria(slug: string): Materia | undefined {
  return MATERIAS.find((m) => m.slug === slug);
}

/** Identificador estável de um módulo no banco, ex.: "matematica-m01". */
export function moduloId(materia: string, numero: number): string {
  return `${materia}-m${String(numero).padStart(2, "0")}`;
}

/** Identificador estável de uma aula no banco, ex.: "matematica-m01-a03". */
export function aulaId(materia: string, modulo: number, aula: number): string {
  return `${moduloId(materia, modulo)}-a${String(aula).padStart(2, "0")}`;
}

export function totalAulas(materia: Materia): number {
  return materia.modulos.length * AULAS_POR_MODULO;
}

export const TOTAL_AULAS = MATERIAS.reduce((s, m) => s + totalAulas(m), 0);

export const ROTULO_TIPO: Record<TipoAula, string> = {
  conteudo: "Aula",
  exercicios: "Lista de exercícios",
  revisao: "Revisão",
  simulado: "Simulado",
};

export function getModulo(slug: string, modulo: number | string) {
  const materia = getMateria(slug);
  const mod = materia?.modulos.find((m) => m.numero === Number(modulo));
  return materia && mod ? { materia, modulo: mod } : null;
}

export interface AulaCompleta {
  id: string;
  materia: Materia;
  modulo: Modulo;
  aula: Aula;
  /** Número da aula na matéria (1..180), como nas imagens do currículo. */
  numeroGlobal: number;
  href: string;
}

function completar(materia: Materia, modulo: Modulo, aula: Aula): AulaCompleta {
  return {
    id: aulaId(materia.slug, modulo.numero, aula.numero),
    materia,
    modulo,
    aula,
    numeroGlobal: (modulo.numero - 1) * AULAS_POR_MODULO + aula.numero,
    href: `/materias/${materia.slug}/${modulo.numero}/${aula.numero}`,
  };
}

/** Todas as aulas de uma matéria, em ordem. */
export function aulasDaMateria(materia: Materia): AulaCompleta[] {
  return materia.modulos.flatMap((mod) => mod.aulas.map((a) => completar(materia, mod, a)));
}

export function getAula(slug: string, modulo: number | string, aula: number | string): AulaCompleta | null {
  const r = getModulo(slug, modulo);
  const a = r?.modulo.aulas.find((x) => x.numero === Number(aula));
  return r && a ? completar(r.materia, r.modulo, a) : null;
}

export function getAulaPorId(id: string): AulaCompleta | null {
  const m = /^([a-z]+)-m(\d{2})-a(\d{2})$/.exec(id);
  return m ? getAula(m[1], Number(m[2]), Number(m[3])) : null;
}

/** Aula anterior e próxima na matéria (atravessa módulos). */
export function vizinhas(atual: AulaCompleta) {
  const todas = aulasDaMateria(atual.materia);
  const i = todas.findIndex((a) => a.id === atual.id);
  return { anterior: todas[i - 1] ?? null, proxima: todas[i + 1] ?? null };
}

/**
 * Aulas de conteúdo que uma atividade (exercícios, revisão, simulado) cobre.
 * - Exercícios e revisão: as aulas de conteúdo do mesmo módulo antes dela.
 * - Revisão e simulado com "Nível" no título: o nível inteiro até aqui;
 *   com "completo", "final" ou "diagnóstico": a matéria até aqui.
 * O motor de exercícios (etapa 4) sorteia as questões dessas aulas.
 */
export function aulasCobertas(atividade: AulaCompleta): AulaCompleta[] {
  const { materia, modulo, aula } = atividade;
  const conteudo = (lista: AulaCompleta[]) => lista.filter((a) => a.aula.tipo === "conteudo");
  const ateAqui = aulasDaMateria(materia).filter((a) => a.numeroGlobal < atividade.numeroGlobal);

  if (aula.tipo !== "exercicios") {
    if (/complet[oa]|final|diagn[oó]stico/i.test(aula.titulo)) return conteudo(ateAqui);
    if (/n[ií]vel/i.test(aula.titulo)) return conteudo(ateAqui.filter((a) => a.modulo.nivel === modulo.nivel));
  }
  const doModulo = conteudo(ateAqui.filter((a) => a.modulo.numero === modulo.numero));
  // Atividade no começo do módulo (raro): usa o módulo inteiro.
  return doModulo.length > 0 ? doModulo : conteudo(modulo.aulas.map((a) => completar(materia, modulo, a)));
}
