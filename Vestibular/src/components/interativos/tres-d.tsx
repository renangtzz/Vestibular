"use client";

/**
 * Sólidos geométricos e moléculas em 3D. O three.js (~150 KB) só é baixado
 * quando a aula tem um destes componentes.
 */
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Box } from "lucide-react";
import { BotaoPequeno, Deslizante, GradeControles, Leitura, Leituras, Opcoes, Quadro } from "./base";
import { fmt } from "./expressao";
import { COR_ELEMENTO, MOLECULAS, NOME_ELEMENTO, type Atomo, type Ligacao, type Molecula } from "./dados/moleculas";
import type { DimensoesSolido, Forma } from "./cena-3d";

function Carregando({ altura }: { altura: number }) {
  return (
    <div style={{ height: altura }} className="flex items-center justify-center gap-2 text-sm text-texto-fraco">
      <Box size={16} className="animate-pulse" aria-hidden /> Carregando 3D…
    </div>
  );
}

const CenaSolido = dynamic(() => import("./cena-3d"), { ssr: false, loading: () => <Carregando altura={320} /> });
const CenaMolecula = dynamic(() => import("./cena-3d").then((m) => m.CenaMolecula), { ssr: false, loading: () => <Carregando altura={320} /> });

/* ================================================================ Solido3D */

const NOME_FORMA: Record<Forma, string> = {
  cubo: "Cubo", paralelepipedo: "Paralelepípedo", prisma: "Prisma regular", piramide: "Pirâmide regular",
  cilindro: "Cilindro", cone: "Cone", esfera: "Esfera", tronco: "Tronco de cone",
};

function calcular(forma: Forma, d: DimensoesSolido) {
  const n = Math.max(3, Math.round(d.lados));
  const areaBasePol = (n * d.a * d.a) / (4 * Math.tan(Math.PI / n));
  const apotemaBase = d.a / (2 * Math.tan(Math.PI / n));
  switch (forma) {
    case "cubo": return { V: d.a ** 3, A: 6 * d.a ** 2, fV: "V = a³", fA: "A = 6a²" };
    case "paralelepipedo": return { V: d.a * d.b * d.h, A: 2 * (d.a * d.b + d.a * d.h + d.b * d.h), fV: "V = a·b·c", fA: "A = 2(ab + ac + bc)" };
    case "prisma": return { V: areaBasePol * d.h, A: 2 * areaBasePol + n * d.a * d.h, fV: "V = A_base · h", fA: "A = 2·A_base + A_lateral" };
    case "piramide": {
      const g = Math.hypot(d.h, apotemaBase);
      return { V: (areaBasePol * d.h) / 3, A: areaBasePol + (n * d.a * g) / 2, fV: "V = A_base · h / 3", fA: "A = A_base + n·(a·g)/2" };
    }
    case "cilindro": return { V: Math.PI * d.a ** 2 * d.h, A: 2 * Math.PI * d.a * (d.a + d.h), fV: "V = πr²h", fA: "A = 2πr(r + h)" };
    case "cone": {
      const g = Math.hypot(d.a, d.h);
      return { V: (Math.PI * d.a ** 2 * d.h) / 3, A: Math.PI * d.a * (d.a + g), fV: "V = πr²h / 3", fA: "A = πr(r + g)" };
    }
    case "tronco": {
      const g = Math.hypot(d.a - d.b, d.h);
      return { V: (Math.PI * d.h * (d.a ** 2 + d.a * d.b + d.b ** 2)) / 3, A: Math.PI * (d.a ** 2 + d.b ** 2 + g * (d.a + d.b)), fV: "V = πh(R² + Rr + r²)/3", fA: "A = π(R² + r² + g(R + r))" };
    }
    default: return { V: (4 / 3) * Math.PI * d.a ** 3, A: 4 * Math.PI * d.a ** 2, fV: "V = 4πr³/3", fA: "A = 4πr²" };
  }
}

/**
 * Sólido geométrico 3D giratório com volume e área calculados.
 * forma: cubo | paralelepipedo | prisma | piramide | cilindro | cone | esfera | tronco
 * trocar: lista de formas que a pessoa pode escolher (padrão: só a forma dada).
 *
 * <Solido3D forma="cilindro" raio={1.5} altura={3} trocar={["cilindro", "cone", "esfera"]} />
 */
export function Solido3D({
  titulo,
  legenda,
  forma = "cubo",
  aresta = 2,
  largura = 1.5,
  raio = 1.5,
  raioMenor = 0.8,
  altura = 3,
  lados = 6,
  trocar,
  unidade = "m",
}: {
  titulo?: string;
  legenda?: string;
  forma?: Forma;
  /** cubo/paralelepípedo (comprimento a), prisma e pirâmide (aresta da base). */
  aresta?: number;
  /** paralelepípedo: largura b. */
  largura?: number;
  raio?: number;
  /** tronco: raio do topo. */
  raioMenor?: number;
  altura?: number;
  /** prisma/pirâmide: número de lados da base. */
  lados?: number;
  trocar?: Forma[];
  unidade?: string;
}) {
  const [f, setF] = useState<Forma>(forma);
  const usaRaio = f === "cilindro" || f === "cone" || f === "esfera" || f === "tronco";
  const [d, setD] = useState<DimensoesSolido>({ a: aresta, b: largura, h: altura, lados });
  const [r, setR] = useState(raio);
  const [r2, setR2] = useState(raioMenor);
  const [arestas, setArestas] = useState(true);
  const [girar, setGirar] = useState(true);
  const dim: DimensoesSolido = usaRaio ? { a: r, b: r2, h: d.h, lados: d.lados } : d;
  const { V, A, fV, fA } = calcular(f, dim);
  const muda = (k: keyof DimensoesSolido) => (v: number) => setD((s) => ({ ...s, [k]: v }));
  const u = unidade;

  return (
    <Quadro
      titulo={titulo ?? NOME_FORMA[f]}
      legenda={legenda ?? "Arraste para girar; use dois dedos ou a roda do mouse para aproximar."}
      rotulo="3D"
      controles={
        <div className="flex flex-col gap-3">
          {trocar && trocar.length > 1 && (
            <Opcoes valor={f} onChange={setF} opcoes={trocar.map((x) => ({ valor: x, rotulo: NOME_FORMA[x] }))} />
          )}
          <GradeControles>
            {usaRaio ? (
              <Deslizante rotulo={f === "tronco" ? "Raio da base R" : "Raio r"} valor={r} min={0.3} max={3} passo={0.1} unidade={u} onChange={setR} />
            ) : (
              <Deslizante rotulo={f === "prisma" || f === "piramide" ? "Aresta da base a" : "Aresta a"} valor={d.a} min={0.5} max={4} passo={0.1} unidade={u} onChange={muda("a")} />
            )}
            {f === "tronco" && <Deslizante rotulo="Raio do topo r" valor={r2} min={0.1} max={3} passo={0.1} unidade={u} onChange={setR2} />}
            {f === "paralelepipedo" && <Deslizante rotulo="Largura b" valor={d.b} min={0.5} max={4} passo={0.1} unidade={u} onChange={muda("b")} />}
            {f !== "cubo" && f !== "esfera" && (
              <Deslizante rotulo={f === "paralelepipedo" ? "Altura c" : "Altura h"} valor={d.h} min={0.5} max={5} passo={0.1} unidade={u} onChange={muda("h")} />
            )}
            {(f === "prisma" || f === "piramide") && <Deslizante rotulo="Lados da base" valor={d.lados} min={3} max={10} passo={1} onChange={muda("lados")} />}
          </GradeControles>
          <Leituras>
            <Leitura rotulo={fV} valor={`${fmt(V)} ${u}³`} cor="var(--nivel-1)" />
            <Leitura rotulo={fA} valor={`${fmt(A)} ${u}²`} cor="var(--nivel-3)" />
          </Leituras>
          <div className="flex flex-wrap gap-2">
            <BotaoPequeno onClick={() => setArestas(!arestas)} ativo={arestas}>Arestas</BotaoPequeno>
            <BotaoPequeno onClick={() => setGirar(!girar)} ativo={girar}>Girar sozinho</BotaoPequeno>
          </div>
        </div>
      }
    >
      <CenaSolido forma={f} d={dim} arestas={arestas} girar={girar} />
    </Quadro>
  );
}

/* ================================================================ Molecula3D */

/**
 * Molécula 3D (bola e vareta). Use uma pronta pelo nome ou passe a sua.
 * Nomes: h2, o2, n2, cl2, hcl, agua, co2, metano, amonia, bf3, becl2, pcl5,
 * sf6, eteno, etino, etano, etanol, benzeno, cloreto-de-sodio.
 * trocar: lista de nomes para comparar na mesma figura.
 *
 * <Molecula3D nome="agua" trocar={["agua", "co2", "metano", "amonia"]} />
 */
export function Molecula3D({
  titulo,
  legenda,
  nome = "agua",
  trocar,
  atomos,
  ligacoes,
  formula,
  geometria,
}: {
  titulo?: string;
  legenda?: string;
  nome?: string;
  trocar?: string[];
  atomos?: Atomo[];
  ligacoes?: Ligacao[];
  formula?: string;
  geometria?: string;
}) {
  const [atual, setAtual] = useState(nome);
  const [girar, setGirar] = useState(true);
  const [rotulos, setRotulos] = useState(true);
  const mol: Molecula | undefined = useMemo(
    () => (atomos && ligacoes ? { nome: titulo ?? "Molécula", formula: formula ?? "", geometria, atomos, ligacoes } : MOLECULAS[atual]),
    [atomos, ligacoes, titulo, formula, geometria, atual],
  );
  if (!mol) {
    return <Quadro titulo="Molécula não encontrada"><p className="p-4 text-sm text-erro">Não há molécula pronta com o nome “{atual}”.</p></Quadro>;
  }
  const elementos = [...new Set(mol.atomos.map((x) => x.el))];

  return (
    <Quadro
      titulo={titulo ?? `${mol.nome} · ${mol.formula}`}
      rotulo="3D"
      legenda={legenda ?? mol.descricao ?? "Arraste para girar; use dois dedos ou a roda do mouse para aproximar."}
      controles={
        <div className="flex flex-col gap-3">
          {trocar && trocar.length > 1 && (
            <Opcoes valor={atual} onChange={setAtual} opcoes={trocar.filter((n) => MOLECULAS[n]).map((n) => ({ valor: n, rotulo: MOLECULAS[n].formula }))} />
          )}
          <Leituras>
            {mol.geometria && <Leitura rotulo="Geometria" valor={mol.geometria} />}
            {mol.angulo && <Leitura rotulo="Ângulo de ligação" valor={mol.angulo} />}
            <Leitura rotulo="Átomos" valor={mol.atomos.length} />
          </Leituras>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {elementos.map((el) => (
              <li key={el} className="flex items-center gap-1.5">
                <span className="inline-block size-3 rounded-full border border-borda" style={{ background: COR_ELEMENTO[el] ?? "#ff69b4" }} aria-hidden />
                <span className="font-mono">{el}</span> <span className="text-texto-suave">{NOME_ELEMENTO[el] ?? ""}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <BotaoPequeno onClick={() => setRotulos(!rotulos)} ativo={rotulos}>Símbolos</BotaoPequeno>
            <BotaoPequeno onClick={() => setGirar(!girar)} ativo={girar}>Girar sozinho</BotaoPequeno>
          </div>
        </div>
      }
    >
      <CenaMolecula molecula={mol} girar={girar} rotulos={rotulos} />
    </Quadro>
  );
}
