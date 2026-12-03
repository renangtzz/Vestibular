/**
 * Moléculas prontas para <Molecula3D nome="..." />. Coordenadas em ångström
 * (aproximadas, geometria experimental/VSEPR). Para uma molécula nova, passe
 * `atomos` e `ligacoes` direto no componente.
 */

export interface Atomo { el: string; x: number; y: number; z: number }
/** [índice do átomo A, índice do átomo B, ordem 1|2|3] */
export type Ligacao = [number, number, number?];

export interface Molecula {
  nome: string;
  formula: string;
  geometria?: string;
  angulo?: string;
  descricao?: string;
  atomos: Atomo[];
  ligacoes: Ligacao[];
  /** Fator do tamanho das esferas (0,42 = bola e vareta; 1 = preenchimento). */
  escalaAtomos?: number;
}

/** Cores CPK (convenção usada em livros e softwares de química). */
export const COR_ELEMENTO: Record<string, string> = {
  H: "#f2f2f2", C: "#8a8a8a", N: "#3f63ff", O: "#ff2a2a", F: "#90e050", Cl: "#1fd01f", Br: "#a62929", I: "#940094",
  S: "#ffd52e", P: "#ff8000", B: "#ffb5b5", Be: "#c2ff00", Na: "#ab5cf2", K: "#8f40d4", Mg: "#8aff00", Ca: "#3dff00",
  Fe: "#e06633", Si: "#f0c8a0", Xe: "#42c0d0", Al: "#bfa6a6",
};
/** Raio relativo para desenhar (≈ raio de van der Waals em Å). */
export const RAIO_ELEMENTO: Record<string, number> = {
  H: 0.55, C: 0.85, N: 0.8, O: 0.78, F: 0.72, Cl: 0.95, Br: 1.05, I: 1.15, S: 0.98, P: 0.98, B: 0.85, Be: 0.8,
  Na: 1.2, K: 1.4, Mg: 1.1, Ca: 1.3, Fe: 1.0, Si: 1.05, Xe: 1.1, Al: 1.05,
};
export const NOME_ELEMENTO: Record<string, string> = {
  H: "hidrogênio", C: "carbono", N: "nitrogênio", O: "oxigênio", F: "flúor", Cl: "cloro", Br: "bromo", I: "iodo",
  S: "enxofre", P: "fósforo", B: "boro", Be: "berílio", Na: "sódio", K: "potássio", Mg: "magnésio", Ca: "cálcio",
  Fe: "ferro", Si: "silício", Xe: "xenônio", Al: "alumínio",
};

const a = (el: string, x: number, y: number, z: number): Atomo => ({ el, x, y, z });

/** Átomo central + ligantes nas direções dadas, a uma distância d. */
function vsepr(central: string, ligante: string, d: number, dirs: number[][], ordem = 1): Pick<Molecula, "atomos" | "ligacoes"> {
  const atomos = [a(central, 0, 0, 0), ...dirs.map(([x, y, z]) => {
    const n = Math.hypot(x, y, z);
    return a(ligante, (x / n) * d, (y / n) * d, (z / n) * d);
  })];
  return { atomos, ligacoes: dirs.map((_, i) => [0, i + 1, ordem] as Ligacao) };
}

const TETRA = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
const TRIGONAL = [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0]];
const OCTA = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const BIPIRAMIDE = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-0.5, 0, 0.866], [-0.5, 0, -0.866]];

function benzeno(): Molecula {
  const atomos: Atomo[] = [];
  const ligacoes: Ligacao[] = [];
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    atomos.push(a("C", 1.39 * Math.cos(t), 1.39 * Math.sin(t), 0));
  }
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    atomos.push(a("H", 2.48 * Math.cos(t), 2.48 * Math.sin(t), 0));
    ligacoes.push([i, (i + 1) % 6, i % 2 ? 1 : 2], [i, i + 6, 1]);
  }
  return {
    nome: "Benzeno", formula: "C₆H₆", geometria: "plana, anel hexagonal", angulo: "120°", atomos, ligacoes,
    descricao: "Anel aromático: as ligações duplas se alternam (ressonância) e, na prática, todas as ligações C–C têm o mesmo comprimento.",
  };
}

function cloretoDeSodio(): Molecula {
  const atomos: Atomo[] = [];
  const ligacoes: Ligacao[] = [];
  const d = 2.82;
  const idx = (i: number, j: number, k: number) => i * 9 + j * 3 + k;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++)
    atomos.push(a((i + j + k) % 2 ? "Cl" : "Na", (i - 1) * d, (j - 1) * d, (k - 1) * d));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
    if (i < 2) ligacoes.push([idx(i, j, k), idx(i + 1, j, k), 1]);
    if (j < 2) ligacoes.push([idx(i, j, k), idx(i, j + 1, k), 1]);
    if (k < 2) ligacoes.push([idx(i, j, k), idx(i, j, k + 1), 1]);
  }
  return {
    nome: "Cloreto de sódio (retículo cristalino)", formula: "NaCl", geometria: "cúbica de face centrada", atomos, ligacoes, escalaAtomos: 0.5,
    descricao: "Composto iônico: não forma moléculas isoladas, e sim um retículo em que cada Na⁺ fica cercado por 6 Cl⁻ e vice-versa. As varetas só indicam vizinhos.",
  };
}

export const MOLECULAS: Record<string, Molecula> = {
  h2: { nome: "Hidrogênio", formula: "H₂", geometria: "linear", atomos: [a("H", -0.37, 0, 0), a("H", 0.37, 0, 0)], ligacoes: [[0, 1, 1]] },
  o2: { nome: "Oxigênio", formula: "O₂", geometria: "linear", atomos: [a("O", -0.6, 0, 0), a("O", 0.6, 0, 0)], ligacoes: [[0, 1, 2]], descricao: "Ligação dupla entre os dois oxigênios." },
  n2: { nome: "Nitrogênio", formula: "N₂", geometria: "linear", atomos: [a("N", -0.55, 0, 0), a("N", 0.55, 0, 0)], ligacoes: [[0, 1, 3]], descricao: "Ligação tripla, muito estável: por isso o N₂ do ar quase não reage." },
  cl2: { nome: "Cloro", formula: "Cl₂", geometria: "linear", atomos: [a("Cl", -1, 0, 0), a("Cl", 1, 0, 0)], ligacoes: [[0, 1, 1]] },
  hcl: { nome: "Cloreto de hidrogênio", formula: "HCl", geometria: "linear", descricao: "Molécula polar: o cloro, mais eletronegativo, puxa os elétrons da ligação.", atomos: [a("H", -0.64, 0, 0), a("Cl", 0.64, 0, 0)], ligacoes: [[0, 1, 1]] },
  agua: {
    nome: "Água", formula: "H₂O", geometria: "angular", angulo: "104,5°",
    descricao: "Dois pares de elétrons livres no oxigênio empurram os hidrogênios e deixam a molécula angular e polar.",
    atomos: [a("O", 0, 0.12, 0), a("H", 0.757, -0.47, 0), a("H", -0.757, -0.47, 0)], ligacoes: [[0, 1, 1], [0, 2, 1]],
  },
  co2: {
    nome: "Dióxido de carbono", formula: "CO₂", geometria: "linear", angulo: "180°",
    descricao: "As ligações C=O são polares, mas se anulam pela simetria: a molécula é apolar.",
    atomos: [a("C", 0, 0, 0), a("O", 1.16, 0, 0), a("O", -1.16, 0, 0)], ligacoes: [[0, 1, 2], [0, 2, 2]],
  },
  metano: { nome: "Metano", formula: "CH₄", geometria: "tetraédrica", angulo: "109,5°", ...vsepr("C", "H", 1.09, TETRA), descricao: "Quatro pares ligantes se afastam ao máximo: tetraedro." },
  amonia: {
    nome: "Amônia", formula: "NH₃", geometria: "piramidal", angulo: "107°", descricao: "Um par de elétrons livre no nitrogênio (no topo) transforma o tetraedro numa pirâmide.",
    atomos: [a("N", 0, 0.12, 0), a("H", 0.94, -0.26, 0), a("H", -0.47, -0.26, 0.814), a("H", -0.47, -0.26, -0.814)],
    ligacoes: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
  },
  bf3: { nome: "Trifluoreto de boro", formula: "BF₃", geometria: "trigonal plana", angulo: "120°", ...vsepr("B", "F", 1.31, TRIGONAL) },
  becl2: { nome: "Cloreto de berílio", formula: "BeCl₂", geometria: "linear", angulo: "180°", ...vsepr("Be", "Cl", 1.8, [[1, 0, 0], [-1, 0, 0]]) },
  pcl5: { nome: "Pentacloreto de fósforo", formula: "PCl₅", geometria: "bipirâmide trigonal", angulo: "90° e 120°", ...vsepr("P", "Cl", 2.05, BIPIRAMIDE) },
  sf6: { nome: "Hexafluoreto de enxofre", formula: "SF₆", geometria: "octaédrica", angulo: "90°", ...vsepr("S", "F", 1.56, OCTA) },
  eteno: {
    nome: "Eteno (etileno)", formula: "C₂H₄", geometria: "trigonal plana em cada C", angulo: "≈120°",
    atomos: [a("C", 0.667, 0, 0), a("C", -0.667, 0, 0), a("H", 1.23, 0.92, 0), a("H", 1.23, -0.92, 0), a("H", -1.23, 0.92, 0), a("H", -1.23, -0.92, 0)],
    ligacoes: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]],
  },
  etino: {
    nome: "Etino (acetileno)", formula: "C₂H₂", geometria: "linear", angulo: "180°", descricao: "Ligação tripla C≡C; usado em maçaricos de solda oxiacetilênica.",
    atomos: [a("C", 0.6, 0, 0), a("C", -0.6, 0, 0), a("H", 1.66, 0, 0), a("H", -1.66, 0, 0)], ligacoes: [[0, 1, 3], [0, 2, 1], [1, 3, 1]],
  },
  etano: {
    nome: "Etano", formula: "C₂H₆", geometria: "tetraédrica em cada C", angulo: "109,5°",
    atomos: [
      a("C", 0.765, 0, 0), a("C", -0.765, 0, 0),
      a("H", 1.16, 1.02, 0), a("H", 1.16, -0.51, 0.88), a("H", 1.16, -0.51, -0.88),
      a("H", -1.16, -1.02, 0), a("H", -1.16, 0.51, 0.88), a("H", -1.16, 0.51, -0.88),
    ],
    ligacoes: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1], [1, 6, 1], [1, 7, 1]],
  },
  etanol: {
    nome: "Etanol", formula: "C₂H₅OH", geometria: "tetraédrica nos C, angular no O", descricao: "O grupo –OH (hidroxila) caracteriza os álcoois e permite ligações de hidrogênio.",
    atomos: [
      a("C", 1.188, -0.383, 0), a("C", 0, 0.553, 0), a("O", -1.187, -0.247, 0), a("H", -1.924, 0.385, 0),
      a("H", 0.026, 1.186, 0.88), a("H", 0.026, 1.186, -0.88), a("H", 2.119, 0.19, 0), a("H", 1.155, -1.022, 0.881), a("H", 1.155, -1.022, -0.881),
    ],
    ligacoes: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [1, 4, 1], [1, 5, 1], [0, 6, 1], [0, 7, 1], [0, 8, 1]],
  },
  benzeno: benzeno(),
  "cloreto-de-sodio": cloretoDeSodio(),
};
