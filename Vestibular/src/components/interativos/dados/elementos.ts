/**
 * Os 118 elementos: número atômico, símbolo, nome, massa atômica (u),
 * categoria, grupo, período, eletronegatividade (Pauling) e estado a 25 °C.
 * Massas arredondadas da IUPAC; entre colchetes na exibição quando o
 * elemento não tem isótopo estável (valor = isótopo mais estável).
 */

export type Categoria =
  | "nao-metal" | "gas-nobre" | "metal-alcalino" | "alcalino-terroso" | "semimetal"
  | "halogenio" | "pos-transicao" | "transicao" | "lantanideo" | "actinideo";

export interface Elemento {
  z: number;
  simbolo: string;
  nome: string;
  massa: number;
  categoria: Categoria;
  grupo: number | null;
  periodo: number;
  eletronegatividade: number | null;
  estado: "sólido" | "líquido" | "gasoso";
  radioativo: boolean;
}

export const NOME_CATEGORIA: Record<Categoria, string> = {
  "nao-metal": "Não metal",
  "gas-nobre": "Gás nobre",
  "metal-alcalino": "Metal alcalino",
  "alcalino-terroso": "Metal alcalino-terroso",
  semimetal: "Semimetal",
  halogenio: "Halogênio",
  "pos-transicao": "Outros metais",
  transicao: "Metal de transição",
  lantanideo: "Lantanídeo",
  actinideo: "Actinídeo",
};

export const COR_CATEGORIA: Record<Categoria, string> = {
  "nao-metal": "#3ddc97",
  "gas-nobre": "#b38cff",
  "metal-alcalino": "#ff6b6b",
  "alcalino-terroso": "#ff9f5a",
  semimetal: "#38c6d9",
  halogenio: "#7be05a",
  "pos-transicao": "#8fa3c4",
  transicao: "#4ea8ff",
  lantanideo: "#f07ec4",
  actinideo: "#d77bf0",
};

export const NOME_FAMILIA: Record<number, string> = {
  1: "Família 1 (IA): metais alcalinos (o H fica aqui, mas não é metal)",
  2: "Família 2 (IIA): metais alcalino-terrosos",
  13: "Família 13 (IIIA): família do boro",
  14: "Família 14 (IVA): família do carbono",
  15: "Família 15 (VA): família do nitrogênio",
  16: "Família 16 (VIA): calcogênios",
  17: "Família 17 (VIIA): halogênios",
  18: "Família 18 (VIIIA): gases nobres",
};

const C: Record<string, Categoria> = {
  nm: "nao-metal", gn: "gas-nobre", al: "metal-alcalino", at: "alcalino-terroso", sm: "semimetal",
  ha: "halogenio", pt: "pos-transicao", tr: "transicao", la: "lantanideo", ac: "actinideo",
};

// z|símbolo|nome|massa|cat|grupo|período|eletronegatividade|estado(s,l,g)
const BRUTO = `1|H|Hidrogênio|1.008|nm|1|1|2.20|g
2|He|Hélio|4.0026|gn|18|1||g
3|Li|Lítio|6.94|al|1|2|0.98|s
4|Be|Berílio|9.0122|at|2|2|1.57|s
5|B|Boro|10.81|sm|13|2|2.04|s
6|C|Carbono|12.011|nm|14|2|2.55|s
7|N|Nitrogênio|14.007|nm|15|2|3.04|g
8|O|Oxigênio|15.999|nm|16|2|3.44|g
9|F|Flúor|18.998|ha|17|2|3.98|g
10|Ne|Neônio|20.180|gn|18|2||g
11|Na|Sódio|22.990|al|1|3|0.93|s
12|Mg|Magnésio|24.305|at|2|3|1.31|s
13|Al|Alumínio|26.982|pt|13|3|1.61|s
14|Si|Silício|28.085|sm|14|3|1.90|s
15|P|Fósforo|30.974|nm|15|3|2.19|s
16|S|Enxofre|32.06|nm|16|3|2.58|s
17|Cl|Cloro|35.45|ha|17|3|3.16|g
18|Ar|Argônio|39.948|gn|18|3||g
19|K|Potássio|39.098|al|1|4|0.82|s
20|Ca|Cálcio|40.078|at|2|4|1.00|s
21|Sc|Escândio|44.956|tr|3|4|1.36|s
22|Ti|Titânio|47.867|tr|4|4|1.54|s
23|V|Vanádio|50.942|tr|5|4|1.63|s
24|Cr|Cromo|51.996|tr|6|4|1.66|s
25|Mn|Manganês|54.938|tr|7|4|1.55|s
26|Fe|Ferro|55.845|tr|8|4|1.83|s
27|Co|Cobalto|58.933|tr|9|4|1.88|s
28|Ni|Níquel|58.693|tr|10|4|1.91|s
29|Cu|Cobre|63.546|tr|11|4|1.90|s
30|Zn|Zinco|65.38|tr|12|4|1.65|s
31|Ga|Gálio|69.723|pt|13|4|1.81|s
32|Ge|Germânio|72.630|sm|14|4|2.01|s
33|As|Arsênio|74.922|sm|15|4|2.18|s
34|Se|Selênio|78.971|nm|16|4|2.55|s
35|Br|Bromo|79.904|ha|17|4|2.96|l
36|Kr|Criptônio|83.798|gn|18|4|3.00|g
37|Rb|Rubídio|85.468|al|1|5|0.82|s
38|Sr|Estrôncio|87.62|at|2|5|0.95|s
39|Y|Ítrio|88.906|tr|3|5|1.22|s
40|Zr|Zircônio|91.224|tr|4|5|1.33|s
41|Nb|Nióbio|92.906|tr|5|5|1.6|s
42|Mo|Molibdênio|95.95|tr|6|5|2.16|s
43|Tc|Tecnécio|98|tr|7|5|1.9|s
44|Ru|Rutênio|101.07|tr|8|5|2.2|s
45|Rh|Ródio|102.91|tr|9|5|2.28|s
46|Pd|Paládio|106.42|tr|10|5|2.20|s
47|Ag|Prata|107.87|tr|11|5|1.93|s
48|Cd|Cádmio|112.41|tr|12|5|1.69|s
49|In|Índio|114.82|pt|13|5|1.78|s
50|Sn|Estanho|118.71|pt|14|5|1.96|s
51|Sb|Antimônio|121.76|sm|15|5|2.05|s
52|Te|Telúrio|127.60|sm|16|5|2.1|s
53|I|Iodo|126.90|ha|17|5|2.66|s
54|Xe|Xenônio|131.29|gn|18|5|2.6|g
55|Cs|Césio|132.91|al|1|6|0.79|s
56|Ba|Bário|137.33|at|2|6|0.89|s
57|La|Lantânio|138.91|la||6|1.10|s
58|Ce|Cério|140.12|la||6|1.12|s
59|Pr|Praseodímio|140.91|la||6|1.13|s
60|Nd|Neodímio|144.24|la||6|1.14|s
61|Pm|Promécio|145|la||6||s
62|Sm|Samário|150.36|la||6|1.17|s
63|Eu|Európio|151.96|la||6||s
64|Gd|Gadolínio|157.25|la||6|1.20|s
65|Tb|Térbio|158.93|la||6||s
66|Dy|Disprósio|162.50|la||6|1.22|s
67|Ho|Hólmio|164.93|la||6|1.23|s
68|Er|Érbio|167.26|la||6|1.24|s
69|Tm|Túlio|168.93|la||6|1.25|s
70|Yb|Itérbio|173.05|la||6||s
71|Lu|Lutécio|174.97|la||6|1.27|s
72|Hf|Háfnio|178.49|tr|4|6|1.3|s
73|Ta|Tântalo|180.95|tr|5|6|1.5|s
74|W|Tungstênio|183.84|tr|6|6|2.36|s
75|Re|Rênio|186.21|tr|7|6|1.9|s
76|Os|Ósmio|190.23|tr|8|6|2.2|s
77|Ir|Irídio|192.22|tr|9|6|2.20|s
78|Pt|Platina|195.08|tr|10|6|2.28|s
79|Au|Ouro|196.97|tr|11|6|2.54|s
80|Hg|Mercúrio|200.59|tr|12|6|2.00|l
81|Tl|Tálio|204.38|pt|13|6|1.62|s
82|Pb|Chumbo|207.2|pt|14|6|2.33|s
83|Bi|Bismuto|208.98|pt|15|6|2.02|s
84|Po|Polônio|209|pt|16|6|2.0|s
85|At|Astato|210|ha|17|6|2.2|s
86|Rn|Radônio|222|gn|18|6||g
87|Fr|Frâncio|223|al|1|7|0.7|s
88|Ra|Rádio|226|at|2|7|0.9|s
89|Ac|Actínio|227|ac||7|1.1|s
90|Th|Tório|232.04|ac||7|1.3|s
91|Pa|Protactínio|231.04|ac||7|1.5|s
92|U|Urânio|238.03|ac||7|1.38|s
93|Np|Netúnio|237|ac||7|1.36|s
94|Pu|Plutônio|244|ac||7|1.28|s
95|Am|Amerício|243|ac||7|1.3|s
96|Cm|Cúrio|247|ac||7|1.3|s
97|Bk|Berquélio|247|ac||7|1.3|s
98|Cf|Califórnio|251|ac||7|1.3|s
99|Es|Einstênio|252|ac||7|1.3|s
100|Fm|Férmio|257|ac||7|1.3|s
101|Md|Mendelévio|258|ac||7|1.3|s
102|No|Nobélio|259|ac||7|1.3|s
103|Lr|Laurêncio|266|ac||7||s
104|Rf|Rutherfórdio|267|tr|4|7||s
105|Db|Dúbnio|268|tr|5|7||s
106|Sg|Seabórgio|269|tr|6|7||s
107|Bh|Bóhrio|270|tr|7|7||s
108|Hs|Hássio|277|tr|8|7||s
109|Mt|Meitnério|278|tr|9|7||s
110|Ds|Darmstádtio|281|tr|10|7||s
111|Rg|Roentgênio|282|tr|11|7||s
112|Cn|Copernício|285|tr|12|7||s
113|Nh|Nihônio|286|pt|13|7||s
114|Fl|Fleróvio|289|pt|14|7||s
115|Mc|Moscóvio|290|pt|15|7||s
116|Lv|Livermório|293|pt|16|7||s
117|Ts|Tenessino|294|ha|17|7||s
118|Og|Oganessônio|294|gn|18|7||s`;

const RADIOATIVOS = new Set([43, 61]);
const ESTADO = { s: "sólido", l: "líquido", g: "gasoso" } as const;

export const ELEMENTOS: Elemento[] = BRUTO.split("\n").map((linha) => {
  const [z, simbolo, nome, massa, cat, grupo, periodo, en, est] = linha.split("|");
  const Z = Number(z);
  return {
    z: Z,
    simbolo,
    nome,
    massa: Number(massa),
    categoria: C[cat],
    grupo: grupo ? Number(grupo) : null,
    periodo: Number(periodo),
    eletronegatividade: en ? Number(en) : null,
    estado: ESTADO[est as keyof typeof ESTADO],
    radioativo: Z > 83 || RADIOATIVOS.has(Z),
  };
});

/* ---------------------------------------------------- distribuição eletrônica */

/** Ordem do diagrama de Linus Pauling. */
const SUBNIVEIS = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"];
const CAPACIDADE: Record<string, number> = { s: 2, p: 6, d: 10, f: 14 };

/** Exceções mais cobradas (meio-preenchido/preenchido no d). */
const EXCECOES: Record<number, Record<string, number>> = {
  24: { "4s": 1, "3d": 5 }, 29: { "4s": 1, "3d": 10 }, 42: { "5s": 1, "4d": 5 }, 47: { "5s": 1, "4d": 10 },
  46: { "5s": 0, "4d": 10 }, 79: { "6s": 1, "5d": 10 }, 78: { "6s": 1, "5d": 9 },
};

export function distribuicao(z: number) {
  const ocup: [string, number][] = [];
  let resto = z;
  for (const s of SUBNIVEIS) {
    if (resto <= 0) break;
    const n = Math.min(resto, CAPACIDADE[s[1]]);
    ocup.push([s, n]);
    resto -= n;
  }
  const exc = EXCECOES[z];
  const final = exc ? ocup.map(([s, n]) => [s, s in exc ? exc[s] : n] as [string, number]).filter(([, n]) => n > 0) : ocup;
  const camadas = ["K", "L", "M", "N", "O", "P", "Q"].map((_, i) => final.filter(([s]) => Number(s[0]) === i + 1).reduce((t, [, n]) => t + n, 0)).filter((n) => n > 0);
  return {
    pauling: ocup.map(([s, n]) => `${s}${sobrescrito(n)}`).join(" "),
    real: exc ? final.map(([s, n]) => `${s}${sobrescrito(n)}`).join(" ") : null,
    camadas,
    valencia: camadas[camadas.length - 1],
  };
}

function sobrescrito(n: number) {
  const m = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return String(n).split("").map((d) => m[Number(d)]).join("");
}
