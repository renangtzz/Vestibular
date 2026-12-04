"use client";

/** Química: tabela periódica, balanceamento de equações e equilíbrio químico. */
import { useMemo, useState } from "react";
import { Check, Lightbulb, Minus, Plus, RotateCcw, X } from "lucide-react";
import { BotaoPequeno, Deslizante, GradeControles, Leitura, Leituras, Opcoes, Quadro, useLargura } from "./base";
import { fmt } from "./expressao";
import { Eixos, criarEscala } from "./plano";
import { COR_CATEGORIA, ELEMENTOS, NOME_CATEGORIA, NOME_FAMILIA, distribuicao, type Categoria, type Elemento } from "./dados/elementos";

/* ================================================================ TabelaPeriodica */

type Coloracao = "categoria" | "eletronegatividade" | "estado";

function posicao(el: Elemento): { linha: number; coluna: number } {
  if (el.categoria === "lantanideo") return { linha: 9, coluna: el.z - 57 + 3 };
  if (el.categoria === "actinideo") return { linha: 10, coluna: el.z - 89 + 3 };
  return { linha: el.periodo, coluna: el.grupo ?? 3 };
}

function corEN(en: number | null) {
  if (en === null) return "var(--superficie-2)";
  const t = Math.min(1, Math.max(0, (en - 0.7) / (4 - 0.7)));
  // de azul (baixa) a vermelho (alta), passando por roxo
  const h = 220 - t * 220;
  return `hsl(${h} 75% 55%)`;
}
const COR_ESTADO = { sólido: "#8fa3c4", líquido: "#4ea8ff", gasoso: "#ffc861" } as const;

/**
 * Tabela periódica clicável. destacar: símbolos a realçar (o resto esmaece).
 * colorir: categoria | eletronegatividade | estado.
 *
 * <TabelaPeriodica destacar={["Li", "Na", "K"]} selecionado="Na" />
 */
export function TabelaPeriodica({
  titulo = "Tabela periódica",
  legenda,
  destacar,
  selecionado = "Fe",
  colorir = "categoria",
}: {
  titulo?: string;
  legenda?: string;
  destacar?: string[];
  selecionado?: string;
  colorir?: Coloracao;
}) {
  const [sel, setSel] = useState(() => ELEMENTOS.find((e) => e.simbolo === selecionado) ?? ELEMENTOS[25]);
  const [modo, setModo] = useState<Coloracao>(colorir);
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const dest = destacar ? new Set(destacar) : null;
  const d = distribuicao(sel.z);
  const cor = (el: Elemento) => (modo === "categoria" ? COR_CATEGORIA[el.categoria] : modo === "estado" ? COR_ESTADO[el.estado] : corEN(el.eletronegatividade));
  const apagado = (el: Elemento) => (dest && !dest.has(el.simbolo)) || (filtro && el.categoria !== filtro);

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Toque num elemento para ver os detalhes. Role a tabela para o lado no celular."}
      controles={
        <div className="flex flex-col gap-3">
          <Opcoes
            rotulo="Cores por"
            valor={modo}
            onChange={setModo}
            opcoes={[{ valor: "categoria", rotulo: "Categoria" }, { valor: "eletronegatividade", rotulo: "Eletronegatividade" }, { valor: "estado", rotulo: "Estado a 25 °C" }]}
          />
          {modo === "categoria" && (
            <ul className="flex flex-wrap gap-1.5">
              {(Object.keys(NOME_CATEGORIA) as Categoria[]).map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => setFiltro(filtro === c ? null : c)}
                    aria-pressed={filtro === c}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors ${filtro === c ? "border-marca text-texto" : "border-borda text-texto-suave hover:text-texto"}`}
                  >
                    <span className="size-2.5 rounded-full" style={{ background: COR_CATEGORIA[c] }} aria-hidden />
                    {NOME_CATEGORIA[c]}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {modo === "eletronegatividade" && (
            <div className="flex items-center gap-2 text-xs text-texto-suave">
              <span>0,7</span>
              <span className="h-2.5 w-40 rounded-full" style={{ background: `linear-gradient(90deg, ${corEN(0.7)}, ${corEN(2.35)}, ${corEN(4)})` }} />
              <span>4,0</span>
              <span className="ml-2">Cresce para a direita e para cima (exceto gases nobres).</span>
            </div>
          )}
          {modo === "estado" && (
            <div className="flex flex-wrap gap-3 text-xs text-texto-suave">
              {Object.entries(COR_ESTADO).map(([k, v]) => (
                <span key={k} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: v }} />{k}</span>
              ))}
            </div>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4 p-3">
        <div className="overflow-x-auto pb-1">
          <div className="grid min-w-[44rem] gap-[3px]" style={{ gridTemplateColumns: "repeat(18, minmax(0, 1fr))", gridTemplateRows: "repeat(7, auto) 0.6rem repeat(2, auto)" }} role="group" aria-label="Tabela periódica">
            {ELEMENTOS.map((el) => {
              const { linha, coluna } = posicao(el);
              const ativo = el.z === sel.z;
              const c = cor(el);
              return (
                <button
                  key={el.z}
                  type="button"
                  onClick={() => setSel(el)}
                  aria-pressed={ativo}
                  className={`relative flex aspect-square min-w-0 flex-col items-center justify-center rounded-[4px] border leading-none transition-[opacity,transform] duration-150 hover:z-10 hover:scale-110 ${ativo ? "z-10 scale-110 border-texto" : "border-transparent"}`}
                  style={{
                    gridRow: linha,
                    gridColumn: coluna,
                    background: `color-mix(in srgb, ${c} 26%, var(--superficie))`,
                    boxShadow: `inset 0 -2px 0 ${c}`,
                    opacity: apagado(el) ? 0.22 : 1,
                  }}
                >
                  <span className="text-[0.55rem] text-texto">{el.z}</span>
                  <span className="text-[0.8rem] font-semibold sm:text-sm">{el.simbolo}</span>
                  <span className="sr-only">, {el.nome}</span>
                </button>
              );
            })}
            <span className="flex items-center justify-center rounded-[4px] border border-dashed border-borda text-[0.55rem] text-texto-fraco" style={{ gridRow: 6, gridColumn: 3 }}>57–71</span>
            <span className="flex items-center justify-center rounded-[4px] border border-dashed border-borda text-[0.55rem] text-texto-fraco" style={{ gridRow: 7, gridColumn: 3 }}>89–103</span>
            {[1, 2, 13, 14, 15, 16, 17, 18].map((g) => (
              <span key={g} className="sr-only">{NOME_FAMILIA[g]}</span>
            ))}
          </div>
        </div>
        <aside className="rounded-cartao border border-borda bg-superficie-2/50 p-4" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-texto-fraco">Z = {sel.z}</p>
              <p className="font-titulo text-4xl font-semibold" style={{ color: COR_CATEGORIA[sel.categoria] }}>{sel.simbolo}</p>
              <p className="font-medium">{sel.nome}</p>
            </div>
            <p className="text-right font-mono text-sm tabular-nums">
              {sel.radioativo && Number.isInteger(sel.massa) ? `[${sel.massa}]` : fmt(sel.massa, 3)}
              <span className="block text-xs text-texto-fraco">u</span>
            </p>
          </div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm sm:grid-cols-[auto_1fr_auto_1fr]">
            <dt className="text-texto-fraco">Categoria</dt><dd>{NOME_CATEGORIA[sel.categoria]}</dd>
            <dt className="text-texto-fraco">Período</dt><dd>{sel.periodo}º ({d.camadas.length} camadas)</dd>
            <dt className="text-texto-fraco">Grupo</dt><dd>{sel.grupo ?? "3 (série f)"}</dd>
            <dt className="text-texto-fraco">Eletroneg.</dt><dd>{sel.eletronegatividade !== null ? fmt(sel.eletronegatividade, 2) : "—"}</dd>
            <dt className="text-texto-fraco">Estado</dt><dd>{sel.estado}{sel.radioativo ? ", radioativo" : ""}</dd>
          </dl>
          {sel.grupo && NOME_FAMILIA[sel.grupo] && <p className="mt-2 text-xs text-texto-suave">{NOME_FAMILIA[sel.grupo]}</p>}
          <p className="mt-3 text-xs text-texto-fraco">Distribuição (diagrama de Pauling)</p>
          <p className="break-words font-mono text-sm">{d.pauling}</p>
          {d.real && <p className="mt-1 text-xs text-aviso">Real (exceção): <span className="font-mono">{d.real}</span></p>}
          <p className="mt-2 text-xs text-texto-fraco">Camadas</p>
          <p className="font-mono text-sm">
            {d.camadas.map((n, i) => `${"KLMNOPQ"[i]} ${n}`).join(" · ")}
          </p>
        </aside>
      </div>
    </Quadro>
  );
}

/* ================================================================ Balanceamento */

/** Conta átomos numa fórmula: "Ca(OH)2" → { Ca: 1, O: 2, H: 2 }. Aceita "·" de hidratos. */
export function contarAtomos(formula: string): Record<string, number> {
  const partes = formula.split(/[·.*]/);
  const total: Record<string, number> = {};
  for (const parte of partes) {
    const m = parte.match(/^(\d+)(.*)$/);
    const mult = m ? Number(m[1]) : 1;
    const corpo = m ? m[2] : parte;
    const pilha: Record<string, number>[] = [{}];
    let i = 0;
    while (i < corpo.length) {
      const c = corpo[i];
      if (c === "(" || c === "[") { pilha.push({}); i++; continue; }
      if (c === ")" || c === "]") {
        i++;
        let num = "";
        while (/\d/.test(corpo[i] ?? "")) num += corpo[i++];
        const grupo = pilha.pop()!;
        const topo = pilha[pilha.length - 1];
        for (const [el, n] of Object.entries(grupo)) topo[el] = (topo[el] ?? 0) + n * (num ? Number(num) : 1);
        continue;
      }
      const el = corpo.slice(i).match(/^[A-Z][a-z]?/);
      if (el) {
        i += el[0].length;
        let num = "";
        while (/\d/.test(corpo[i] ?? "")) num += corpo[i++];
        const topo = pilha[pilha.length - 1];
        topo[el[0]] = (topo[el[0]] ?? 0) + (num ? Number(num) : 1);
        continue;
      }
      i++; // ignora cargas e espaços
    }
    for (const [el, n] of Object.entries(pilha[0])) total[el] = (total[el] ?? 0) + n * mult;
  }
  return total;
}

/** Menores coeficientes inteiros (núcleo da matriz de átomos por eliminação de Gauss). */
export function resolverBalanceamento(especies: string[], nReagentes: number): number[] | null {
  const contagens = especies.map(contarAtomos);
  const els = [...new Set(contagens.flatMap((c) => Object.keys(c)))];
  const n = especies.length;
  const M = els.map((el) => contagens.map((c, j) => (c[el] ?? 0) * (j < nReagentes ? 1 : -1)));
  // eliminação em frações (números pequenos: double basta, com arredondamento)
  const linhas = M.map((l) => [...l]);
  const pivos: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < linhas.length; c++) {
    let p = r;
    while (p < linhas.length && Math.abs(linhas[p][c]) < 1e-9) p++;
    if (p === linhas.length) continue;
    [linhas[r], linhas[p]] = [linhas[p], linhas[r]];
    const piv = linhas[r][c];
    linhas[r] = linhas[r].map((v) => v / piv);
    for (let k = 0; k < linhas.length; k++) {
      if (k !== r && Math.abs(linhas[k][c]) > 1e-12) {
        const f = linhas[k][c];
        linhas[k] = linhas[k].map((v, j) => v - f * linhas[r][j]);
      }
    }
    pivos.push(c);
    r++;
  }
  const livres = Array.from({ length: n }, (_, i) => i).filter((i) => !pivos.includes(i));
  if (livres.length !== 1) return null;
  const livre = livres[0];
  const x = new Array(n).fill(0);
  x[livre] = 1;
  pivos.forEach((c, i) => (x[c] = -linhas[i][livre]));
  if (x.some((v) => v <= 0)) return null;
  for (let mult = 1; mult <= 1000; mult++) {
    const y = x.map((v) => v * mult);
    if (y.every((v) => Math.abs(v - Math.round(v)) < 1e-6)) return y.map((v) => Math.round(v));
  }
  return null;
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const formulaBonita = (f: string) => f.replace(/(?<=[A-Za-z)\]])(\d+)/g, (m) => m.split("").map((d) => SUB[Number(d)]).join(""));

const METAIS = new Set(ELEMENTOS.filter((e) => !["nao-metal", "gas-nobre", "halogenio", "semimetal"].includes(e.categoria)).map((e) => e.simbolo));

/**
 * Balanceamento por tentativas: ajuste os coeficientes com + e − e veja a
 * contagem de átomos de cada lado. Dica segue a regra MACHO
 * (Metais, Ametais, Carbono, Hidrogênio, Oxigênio).
 *
 * <Balanceamento reagentes={["C3H8", "O2"]} produtos={["CO2", "H2O"]} />
 */
export function Balanceamento({
  titulo = "Balanceie a equação",
  legenda,
  reagentes,
  produtos,
}: {
  titulo?: string;
  legenda?: string;
  reagentes: string[];
  produtos: string[];
}) {
  const especies = useMemo(() => [...reagentes, ...produtos], [reagentes, produtos]);
  const [coef, setCoef] = useState<number[]>(() => especies.map(() => 1));
  const [dica, setDica] = useState<string | null>(null);
  const [mostrar, setMostrar] = useState(false);
  const solucao = useMemo(() => resolverBalanceamento(especies, reagentes.length), [especies, reagentes.length]);
  const contagens = useMemo(() => especies.map(contarAtomos), [especies]);
  const els = [...new Set(contagens.flatMap((c) => Object.keys(c)))];
  const lado = (de: number, ate: number, el: string) => contagens.slice(de, ate).reduce((s, c, i) => s + (c[el] ?? 0) * coef[de + i], 0);
  const linhas = els.map((el) => ({ el, esq: lado(0, reagentes.length, el), dir: lado(reagentes.length, especies.length, el) }));
  const balanceada = linhas.every((l) => l.esq === l.dir);
  const g = coef.reduce((a, b) => mdc(a, b));
  const minimos = balanceada && g === 1;

  function pedirDica() {
    const ordem = [...els].sort((a, b) => peso(a) - peso(b));
    const el = ordem.find((x) => linhas.find((l) => l.el === x)!.esq !== linhas.find((l) => l.el === x)!.dir);
    if (!el) return setDica("Está tudo igual dos dois lados. Confira se os coeficientes são os menores inteiros possíveis.");
    const l = linhas.find((x) => x.el === el)!;
    setDica(`Ajuste o ${el} (${l.esq} à esquerda, ${l.dir} à direita). Regra MACHO: metais, ametais, carbono, hidrogênio e, por último, oxigênio.`);
  }
  const peso = (el: string) => (el === "O" ? 5 : el === "H" ? 4 : el === "C" ? 3 : METAIS.has(el) ? 1 : 2);

  const termo = (f: string, i: number) => (
    <span key={i} className="inline-flex items-center gap-1">
      <span className="inline-flex items-center overflow-hidden rounded-controle border border-borda">
        <button type="button" aria-label={`Diminuir coeficiente de ${f}`} onClick={() => setCoef((c) => c.map((v, j) => (j === i ? Math.max(1, v - 1) : v)))} className="grid size-9 place-items-center text-texto-suave hover:bg-superficie-2 hover:text-texto"><Minus size={14} /></button>
        <span className="min-w-7 text-center font-mono text-lg font-semibold tabular-nums text-marca">{coef[i]}</span>
        <button type="button" aria-label={`Aumentar coeficiente de ${f}`} onClick={() => setCoef((c) => c.map((v, j) => (j === i ? Math.min(20, v + 1) : v)))} className="grid size-9 place-items-center text-texto-suave hover:bg-superficie-2 hover:text-texto"><Plus size={14} /></button>
      </span>
      <span className="font-mono text-lg">{formulaBonita(f)}</span>
    </span>
  );

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "A massa se conserva (Lavoisier): cada elemento precisa ter o mesmo número de átomos nos dois lados."}
      controles={
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <BotaoPequeno onClick={pedirDica}><Lightbulb size={14} aria-hidden /> Dica</BotaoPequeno>
            {solucao && <BotaoPequeno onClick={() => setMostrar(!mostrar)} ativo={mostrar}>{mostrar ? "Esconder resposta" : "Ver resposta"}</BotaoPequeno>}
            <BotaoPequeno onClick={() => { setCoef(especies.map(() => 1)); setDica(null); setMostrar(false); }}><RotateCcw size={14} aria-hidden /> Recomeçar</BotaoPequeno>
          </div>
          {dica && <p className="text-sm text-texto-suave">{dica}</p>}
          {mostrar && solucao && (
            <p className="font-mono text-sm">
              {reagentes.map((f, i) => `${solucao[i] > 1 ? solucao[i] + " " : ""}${formulaBonita(f)}`).join(" + ")} →{" "}
              {produtos.map((f, i) => `${solucao[reagentes.length + i] > 1 ? solucao[reagentes.length + i] + " " : ""}${formulaBonita(f)}`).join(" + ")}
            </p>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
          {reagentes.map((f, i) => (
            <span key={i} className="inline-flex items-center gap-2">{i > 0 && <span className="text-texto-fraco">+</span>}{termo(f, i)}</span>
          ))}
          <span className="px-1 text-xl text-texto-suave">→</span>
          {produtos.map((f, i) => (
            <span key={i} className="inline-flex items-center gap-2">{i > 0 && <span className="text-texto-fraco">+</span>}{termo(f, reagentes.length + i)}</span>
          ))}
        </div>
        <table className="w-full max-w-md text-sm">
          <thead>
            <tr className="text-left text-texto-fraco"><th className="py-1 font-normal">Elemento</th><th className="font-normal">Reagentes</th><th className="font-normal">Produtos</th><th><span className="sr-only">Situação</span></th></tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {linhas.map((l) => (
              <tr key={l.el} className="border-t border-borda">
                <td className="py-1.5">{l.el}</td>
                <td>{l.esq}</td>
                <td>{l.dir}</td>
                <td>{l.esq === l.dir ? <Check size={16} className="text-sucesso" aria-label="igual" /> : <X size={16} className="text-erro" aria-label="diferente" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p role="status" className={`text-sm font-medium ${balanceada ? "text-sucesso" : "text-texto-suave"}`}>
          {balanceada ? (minimos ? "Equação balanceada com os menores coeficientes inteiros." : `Balanceada, mas dá para dividir tudo por ${g}.`) : "Ainda não está balanceada."}
        </p>
      </div>
    </Quadro>
  );
}

const SUP = ["⁰", "¹", "²", "³", "⁴", "⁵"];

function mdc(a: number, b: number): number {
  return b ? mdc(b, a % b) : a;
}

/* ================================================================ Equilibrio */

/**
 * Equilíbrio químico aA ⇌ bB: concentrações ao longo do tempo. Mude as
 * constantes de velocidade e veja Kc = k₁/k₂; perturbe o sistema para ver
 * o princípio de Le Chatelier.
 *
 * <Equilibrio reacao="N₂O₄ ⇌ 2 NO₂" a={1} b={2} nomeA="N₂O₄" nomeB="NO₂" />
 */
export function Equilibrio({
  titulo = "Equilíbrio químico",
  legenda,
  reacao = "A ⇌ B",
  nomeA = "A",
  nomeB = "B",
  a = 1,
  b = 1,
  k1 = 0.6,
  k2 = 0.3,
  inicialA = 1,
  inicialB = 0,
}: {
  titulo?: string;
  legenda?: string;
  reacao?: string;
  nomeA?: string;
  nomeB?: string;
  a?: number;
  b?: number;
  k1?: number;
  k2?: number;
  inicialA?: number;
  inicialB?: number;
}) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = Math.round(Math.min(340, Math.max(220, W * 0.5)));
  const [kd, setKd] = useState(k1);
  const [ki, setKi] = useState(k2);
  const [A0, setA0] = useState(inicialA);
  const [pert, setPert] = useState<"nenhuma" | "addA" | "addB" | "remB">("nenhuma");
  const T = 20;
  const tPert = T / 2;

  const serie = useMemo(() => {
    const pts: { t: number; A: number; B: number }[] = [];
    let A = A0;
    let B = inicialB;
    const dt = 0.01;
    let aplicada = false;
    for (let t = 0; t <= T + 1e-9; t += dt) {
      if (!aplicada && pert !== "nenhuma" && t >= tPert) {
        if (pert === "addA") A += 0.6;
        if (pert === "addB") B += 0.6;
        if (pert === "remB") B *= 0.3;
        aplicada = true;
        pts.push({ t, A, B });
      }
      if (Math.round(t / dt) % 10 === 0) pts.push({ t, A, B });
      const r = kd * Math.pow(Math.max(A, 0), a) - ki * Math.pow(Math.max(B, 0), b);
      A -= a * r * dt;
      B += b * r * dt;
    }
    return pts;
  }, [kd, ki, A0, inicialB, a, b, pert, tPert]);

  const yMax = Math.max(0.5, ...serie.map((p) => Math.max(p.A, p.B))) * 1.15;
  const e = criarEscala(W, H, [0, T], [0, yMax], { esq: 40, dir: 12, topo: 12, base: 28 });
  const cam = (k: "A" | "B") => serie.map((p, i) => `${i ? "L" : "M"}${e.px(p.t).toFixed(1)},${e.py(p[k]).toFixed(1)}`).join("");
  const fim = serie[serie.length - 1];
  const Kc = kd / ki;
  const Q = Math.pow(fim.B, b) / Math.pow(fim.A, a);

  return (
    <Quadro
      titulo={`${titulo}: ${reacao}`}
      legenda={legenda ?? "No equilíbrio as velocidades direta e inversa se igualam e as concentrações param de mudar (mas não ficam iguais entre si)."}
      controles={
        <div className="flex flex-col gap-3">
          <GradeControles>
            <Deslizante rotulo="k₁ (direta)" valor={kd} min={0.05} max={2} passo={0.05} onChange={setKd} cor="var(--marca)" />
            <Deslizante rotulo="k₂ (inversa)" valor={ki} min={0.05} max={2} passo={0.05} onChange={setKi} cor="var(--nivel-3)" />
            <Deslizante rotulo={`[${nomeA}] inicial`} valor={A0} min={0.1} max={2} passo={0.1} unidade="mol/L" onChange={setA0} />
          </GradeControles>
          <Opcoes
            rotulo={`Em t = ${tPert} s:`}
            valor={pert}
            onChange={setPert}
            opcoes={[
              { valor: "nenhuma", rotulo: "nada" },
              { valor: "addA", rotulo: `adicionar ${nomeA}` },
              { valor: "addB", rotulo: `adicionar ${nomeB}` },
              { valor: "remB", rotulo: `retirar ${nomeB}` },
            ]}
          />
          <Leituras>
            <Leitura rotulo="Kc = k₁/k₂" valor={fmt(Kc, 3)} cor="var(--nivel-1)" />
            <Leitura rotulo={`[${nomeA}] final`} valor={`${fmt(fim.A, 3)} mol/L`} cor="var(--marca)" />
            <Leitura rotulo={`[${nomeB}] final`} valor={`${fmt(fim.B, 3)} mol/L`} cor="var(--nivel-3)" />
            <Leitura rotulo={`[${nomeB}]${b > 1 ? SUP[b] : ""}/[${nomeA}]${a > 1 ? SUP[a] : ""} final`} valor={fmt(Q, 3)} />
          </Leituras>
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label={`Concentrações de ${nomeA} e ${nomeB} ao longo do tempo`}>
          <Eixos e={e} rotuloX="tempo (s)" rotuloY="mol/L" />
          {pert !== "nenhuma" && <line x1={e.px(tPert)} x2={e.px(tPert)} y1={e.py(yMax)} y2={e.py(0)} stroke="var(--aviso)" strokeDasharray="4 4" />}
          <path d={cam("A")} fill="none" stroke="var(--marca)" strokeWidth={2.5} />
          <path d={cam("B")} fill="none" stroke="var(--nivel-3)" strokeWidth={2.5} />
          <text x={e.px(T) - 4} y={e.py(fim.A) - 6} fontSize={12} textAnchor="end" fill="var(--marca)">[{nomeA}]</text>
          <text x={e.px(T) - 4} y={e.py(fim.B) - 6} fontSize={12} textAnchor="end" fill="var(--nivel-3)">[{nomeB}]</text>
        </svg>
      </div>
    </Quadro>
  );
}
