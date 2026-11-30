/**
 * Currículo do site: matérias e módulos.
 *
 * Este arquivo é a fonte única do currículo. O banco (tabelas subjects e
 * modules) é preenchido a partir dele com `npm run gerar-seed`, que gera
 * supabase/migrations/0002_seed_curriculo.sql.
 *
 * Etapa 2 acrescenta as 10 aulas de cada módulo (campo `aulas`).
 */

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
  /** Preenchido na etapa 2. */
  aulas?: Aula[];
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

function mods(nivelAte: [number, number], titulos: string[]): Modulo[] {
  const [fimN1, fimN2] = nivelAte;
  return titulos.map((titulo, i) => {
    const numero = i + 1;
    const nivel: Nivel = numero <= fimN1 ? 1 : numero <= fimN2 ? 2 : 3;
    return { numero, titulo, nivel };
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
    ]),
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
    ]),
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
    ]),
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
    ]),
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
    ]),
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
    ]),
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
