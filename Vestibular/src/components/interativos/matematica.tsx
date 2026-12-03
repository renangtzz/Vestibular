"use client";

/**
 * Matemática: gráfico de funções com parâmetros, círculo trigonométrico,
 * reta tangente (derivada) e área sob a curva (integral).
 */
import { useId, useMemo, useState } from "react";
import { compilarSeguro, derivar, fmt, integrar, type Variaveis } from "./expressao";
import { CORES_SERIES, Deslizante, GradeControles, Leitura, Leituras, Opcoes, Quadro, useLargura } from "./base";
import { Eixos, Recorte, caminhoFuncao, criarEscala, type Faixa } from "./plano";

export interface Parametro {
  /** Nome usado na expressão (ex.: "a"). */
  nome: string;
  min: number;
  max: number;
  passo?: number;
  valor: number;
  /** Texto do controle; padrão = nome. */
  rotulo?: string;
}

type FuncaoEntrada = string | { expr: string; rotulo?: string; cor?: string; tracejada?: boolean };

const idSeguro = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");
const alturaPara = (largura: number, proporcao = 0.62) => Math.round(Math.min(460, Math.max(230, largura * proporcao)));

function useParametros(parametros: Parametro[] = []) {
  const [valores, setValores] = useState<Variaveis>(() => Object.fromEntries(parametros.map((p) => [p.nome, p.valor])));
  const controles = parametros.length > 0 && (
    <GradeControles>
      {parametros.map((p, i) => (
        <Deslizante
          key={p.nome}
          rotulo={p.rotulo ?? p.nome}
          valor={valores[p.nome]}
          min={p.min}
          max={p.max}
          passo={p.passo ?? 0.1}
          cor={CORES_SERIES[(i + 2) % CORES_SERIES.length]}
          onChange={(v) => setValores((s) => ({ ...s, [p.nome]: v }))}
        />
      ))}
    </GradeControles>
  );
  return { valores, controles };
}

function valorOuExpr(v: number | string, nomes: string[], vars: Variaveis) {
  return typeof v === "number" ? v : compilarSeguro(v, nomes).f(vars);
}

/* ================================================================ Grafico */

/**
 * Gráfico de uma ou mais funções de x, com controles deslizantes.
 *
 * <Grafico
 *   funcoes={["a*x^2 + b*x + c"]}
 *   parametros={[{ nome: "a", min: -3, max: 3, valor: 1 }, { nome: "b", min: -5, max: 5, valor: 0 }, { nome: "c", min: -5, max: 5, valor: 0 }]}
 *   pontos={[{ x: "-b/(2a)", y: "c - b^2/(4a)", rotulo: "vértice" }]}
 *   x={[-6, 6]} y={[-6, 6]}
 * />
 */
export function Grafico({
  titulo,
  legenda,
  funcoes,
  parametros = [],
  x = [-10, 10],
  y = [-10, 10],
  pontos = [],
  rotuloX = "x",
  rotuloY = "y",
}: {
  titulo?: string;
  legenda?: string;
  funcoes: FuncaoEntrada[];
  parametros?: Parametro[];
  x?: Faixa;
  y?: Faixa;
  pontos?: { x: number | string; y: number | string; rotulo?: string }[];
  rotuloX?: string;
  rotuloY?: string;
}) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  const altura = alturaPara(largura);
  const e = criarEscala(largura, altura, x, y);
  const { valores, controles } = useParametros(parametros);
  const nomes = ["x", ...parametros.map((p) => p.nome)];
  const lista = useMemo(
    () =>
      funcoes.map((f, i) => {
        const o = typeof f === "string" ? { expr: f } : f;
        return { ...o, cor: o.cor ?? CORES_SERIES[i % CORES_SERIES.length], ...compilarSeguro(o.expr, nomes) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nomes deriva de parametros
    [funcoes, parametros],
  );
  const [cursor, setCursor] = useState<number | null>(null);
  const clip = idSeguro(useId());

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda}
      controles={
        <div className="flex flex-col gap-3">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-sm">
            {lista.map((f, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="inline-block h-0.5 w-5" style={{ background: f.cor }} aria-hidden />
                <span>{f.rotulo ?? `${lista.length > 1 ? `f${i + 1}(x)` : "f(x)"} = ${f.expr}`}</span>
                {f.erro && <span className="text-erro">({f.erro})</span>}
              </li>
            ))}
          </ul>
          {controles}
        </div>
      }
    >
      <div ref={ref}>
        <svg
          width={largura}
          height={altura}
          className="block touch-none select-none"
          role="img"
          aria-label={`Gráfico de ${lista.map((f) => f.expr).join(" e ")}`}
          onPointerMove={(ev) => {
            const r = ev.currentTarget.getBoundingClientRect();
            setCursor(e.vx(ev.clientX - r.left));
          }}
          onPointerLeave={() => setCursor(null)}
        >
          <defs><Recorte id={clip} e={e} /></defs>
          <Eixos e={e} rotuloX={rotuloX} rotuloY={rotuloY} />
          <g clipPath={`url(#${clip})`} fill="none" strokeWidth={2.5} strokeLinejoin="round">
            {lista.map((f, i) => (
              <path key={i} d={caminhoFuncao(e, (xx) => f.f({ ...valores, x: xx }))} stroke={f.cor} strokeDasharray={f.tracejada ? "6 5" : undefined} />
            ))}
            {pontos.map((p, i) => {
              const px = valorOuExpr(p.x, nomes, valores);
              const py = valorOuExpr(p.y, nomes, valores);
              if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
              return (
                <g key={i}>
                  <circle cx={e.px(px)} cy={e.py(py)} r={5} fill="var(--superficie)" stroke="var(--aviso)" strokeWidth={2.5} />
                  <text x={e.px(px) + 8} y={e.py(py) - 8} fill="var(--aviso)" fontSize={12} stroke="var(--superficie)" strokeWidth={4} paintOrder="stroke">
                    {p.rotulo ? `${p.rotulo} ` : ""}({fmt(px)}; {fmt(py)})
                  </text>
                </g>
              );
            })}
            {cursor !== null && cursor >= x[0] && cursor <= x[1] && (
              <g>
                <line x1={e.px(cursor)} x2={e.px(cursor)} y1={e.py(y[1])} y2={e.py(y[0])} stroke="var(--texto-fraco)" strokeDasharray="3 4" strokeWidth={1} />
                {lista.map((f, i) => {
                  const v = f.f({ ...valores, x: cursor });
                  return Number.isFinite(v) ? <circle key={i} cx={e.px(cursor)} cy={e.py(v)} r={4} fill={f.cor} /> : null;
                })}
              </g>
            )}
          </g>
        </svg>
        {cursor !== null && cursor >= x[0] && cursor <= x[1] && (
          <div className="pointer-events-none absolute left-3 top-3 rounded-controle border border-borda bg-superficie/90 px-2 py-1 font-mono text-xs tabular-nums">
            x = {fmt(cursor)}
            {lista.map((f, i) => (
              <span key={i} className="block" style={{ color: f.cor }}>
                {f.rotulo ?? (lista.length > 1 ? `f${i + 1}` : "f")} = {fmt(f.f({ ...valores, x: cursor }))}
              </span>
            ))}
          </div>
        )}
      </div>
    </Quadro>
  );
}

/* ================================================== CirculoTrigonometrico */

const ANGULOS_NOTAVEIS = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

function radianosTexto(graus: number) {
  const mapa: Record<number, string> = {
    0: "0", 30: "π/6", 45: "π/4", 60: "π/3", 90: "π/2", 120: "2π/3", 135: "3π/4", 150: "5π/6", 180: "π",
    210: "7π/6", 225: "5π/4", 240: "4π/3", 270: "3π/2", 300: "5π/3", 315: "7π/4", 330: "11π/6", 360: "2π",
  };
  return mapa[graus] ?? `${fmt((graus * Math.PI) / 180, 3)} rad`;
}

/**
 * Círculo trigonométrico: arraste o ponto (ou use o controle) e veja seno,
 * cosseno e tangente. mostrar: quais segmentos aparecem.
 *
 * <CirculoTrigonometrico angulo={30} mostrar={["seno", "cosseno", "tangente"]} />
 */
export function CirculoTrigonometrico({
  titulo = "Círculo trigonométrico",
  legenda,
  angulo = 30,
  mostrar = ["seno", "cosseno", "tangente"],
  grafico = true,
}: {
  titulo?: string;
  legenda?: string;
  angulo?: number;
  mostrar?: ("seno" | "cosseno" | "tangente")[];
  /** Mostra ao lado o gráfico de sen e cos com o ângulo atual. */
  grafico?: boolean;
}) {
  const [graus, setGraus] = useState(angulo);
  const [ref, largura] = useLargura<HTMLDivElement>();
  const lado = largura >= 640 && grafico;
  const tamanho = Math.min(lado ? largura * 0.45 : largura, 420);
  const R = tamanho * 0.36;
  const cx = tamanho / 2;
  const cy = tamanho / 2;
  const rad = (graus * Math.PI) / 180;
  const sen = Math.sin(rad);
  const cos = Math.cos(rad);
  const tan = Math.tan(rad);
  const px = cx + R * cos;
  const py = cy - R * sen;
  const ver = new Set(mostrar);
  const tanValida = Math.abs(cos) > 0.02;

  function arrastar(ev: React.PointerEvent<SVGSVGElement>) {
    if (ev.buttons !== 1 && ev.pointerType === "mouse") return;
    const r = ev.currentTarget.getBoundingClientRect();
    const a = Math.atan2(-(ev.clientY - r.top - cy), ev.clientX - r.left - cx);
    let g = Math.round((a * 180) / Math.PI);
    if (g < 0) g += 360;
    const prox = ANGULOS_NOTAVEIS.find((n) => Math.abs(n - g) <= 2);
    setGraus(prox ?? g);
  }

  const larguraGraf = lado ? largura - tamanho - 16 : largura;
  const altGraf = lado ? tamanho : 200;
  const eg = criarEscala(larguraGraf, altGraf, [0, 2 * Math.PI], [-1.3, 1.3]);
  const arco = `M${cx + 22},${cy} A22,22 0 ${graus > 180 ? 1 : 0} 0 ${cx + 22 * cos},${cy - 22 * sen}`;

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Arraste o ponto sobre o círculo. Os ângulos notáveis atraem o ponto."}
      controles={
        <div className="flex flex-col gap-3">
          <Deslizante rotulo="Ângulo θ" valor={graus} min={0} max={360} passo={1} unidade="°" onChange={setGraus} />
          <Leituras>
            <Leitura rotulo="θ em radianos" valor={radianosTexto(graus)} />
            {ver.has("seno") && <Leitura rotulo="sen θ" valor={fmt(sen, 3)} cor="var(--nivel-1)" />}
            {ver.has("cosseno") && <Leitura rotulo="cos θ" valor={fmt(cos, 3)} cor="var(--marca)" />}
            {ver.has("tangente") && <Leitura rotulo="tg θ" valor={tanValida ? fmt(tan, 3) : "não existe"} cor="var(--nivel-3)" />}
          </Leituras>
        </div>
      }
    >
      <div ref={ref} className={lado ? "flex items-center gap-4" : "flex flex-col"}>
        <svg
          width={tamanho}
          height={tamanho}
          className="mx-auto block shrink-0 touch-none select-none"
          role="img"
          aria-label={`Círculo trigonométrico com θ = ${graus} graus`}
          onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); arrastar(ev); }}
          onPointerMove={arrastar}
        >
          <g stroke="var(--borda)">
            <line x1={4} x2={tamanho - 4} y1={cy} y2={cy} />
            <line y1={4} y2={tamanho - 4} x1={cx} x2={cx} />
          </g>
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--texto-fraco)" strokeWidth={1.5} />
          {ANGULOS_NOTAVEIS.map((n) => {
            const a = (n * Math.PI) / 180;
            return <circle key={n} cx={cx + R * Math.cos(a)} cy={cy - R * Math.sin(a)} r={2} fill="var(--texto-fraco)" />;
          })}
          {ver.has("tangente") && tanValida && Math.abs(tan) < 6 && (
            <g stroke="var(--nivel-3)" strokeWidth={2.5}>
              <line x1={cx + R} x2={cx + R} y1={cy - 4 * R} y2={cy + 4 * R} strokeWidth={1} strokeDasharray="3 4" opacity={0.6} />
              <line x1={cx + R} x2={cx + R} y1={cy} y2={cy - R * tan} />
              <line x1={cx} y1={cy} x2={cx + R} y2={cy - R * tan} strokeWidth={1} strokeDasharray="4 4" />
            </g>
          )}
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--texto)" strokeWidth={2} />
          {ver.has("cosseno") && <line x1={cx} y1={cy} x2={px} y2={cy} stroke="var(--marca)" strokeWidth={3.5} />}
          {ver.has("seno") && <line x1={px} y1={cy} x2={px} y2={py} stroke="var(--nivel-1)" strokeWidth={3.5} />}
          <path d={arco} fill="none" stroke="var(--aviso)" strokeWidth={1.5} />
          <text x={cx + 26} y={cy - 8} fontSize={12} fill="var(--aviso)">θ</text>
          <circle cx={px} cy={py} r={9} fill="var(--aviso)" stroke="var(--superficie)" strokeWidth={2} className="cursor-grab" />
          <g fontSize={11} fill="var(--texto-fraco)" fontFamily="var(--fonte-mono), monospace">
            <text x={cx + R + 4} y={cy + 14}>1</text>
            <text x={cx - R - 14} y={cy + 14}>−1</text>
            <text x={cx + 4} y={cy - R - 4}>1</text>
            <text x={cx + 4} y={cy + R + 14}>−1</text>
          </g>
        </svg>
        {grafico && (
          <svg width={larguraGraf} height={altGraf} className="block" role="img" aria-label="Gráficos de seno e cosseno">
            <Eixos e={eg} formatoX={(v) => fmt(v, 1)} rotuloX="θ (rad)" />
            <path d={caminhoFuncao(eg, Math.sin)} fill="none" stroke="var(--nivel-1)" strokeWidth={2} />
            <path d={caminhoFuncao(eg, Math.cos)} fill="none" stroke="var(--marca)" strokeWidth={2} />
            <line x1={eg.px(rad % (2 * Math.PI))} x2={eg.px(rad % (2 * Math.PI))} y1={eg.py(1.3)} y2={eg.py(-1.3)} stroke="var(--aviso)" strokeDasharray="3 4" />
            <circle cx={eg.px(rad % (2 * Math.PI))} cy={eg.py(sen)} r={4.5} fill="var(--nivel-1)" />
            <circle cx={eg.px(rad % (2 * Math.PI))} cy={eg.py(cos)} r={4.5} fill="var(--marca)" />
            <text x={eg.px(0.15)} y={14} fontSize={12} fill="var(--nivel-1)">sen</text>
            <text x={eg.px(0.15) + 34} y={14} fontSize={12} fill="var(--marca)">cos</text>
          </svg>
        )}
      </div>
    </Quadro>
  );
}

/* ================================================================ RetaTangente */

/**
 * Derivada como inclinação da reta tangente. Arraste no gráfico ou mova x₀.
 * secante: mostra também a reta secante com Δx ajustável (limite → tangente).
 *
 * <RetaTangente funcao="x^3 - 3x" x0={1.5} x={[-3, 3]} y={[-5, 5]} secante />
 */
export function RetaTangente({
  titulo = "Derivada: a inclinação da reta tangente",
  legenda,
  funcao,
  x0 = 1,
  x = [-5, 5],
  y = [-5, 5],
  secante = false,
  mostrarDerivada = false,
}: {
  titulo?: string;
  legenda?: string;
  funcao: string;
  x0?: number;
  x?: Faixa;
  y?: Faixa;
  secante?: boolean;
  /** Desenha também o gráfico de f'(x), tracejado. */
  mostrarDerivada?: boolean;
}) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  const altura = alturaPara(largura);
  const e = criarEscala(largura, altura, x, y);
  const { f, erro } = useMemo(() => compilarSeguro(funcao), [funcao]);
  const [a, setA] = useState(x0);
  const [dx, setDx] = useState(1.5);
  const clip = idSeguro(useId());
  const fa = f({ x: a });
  const m = derivar(f, { x: a });
  const tangente = (xx: number) => fa + m * (xx - a);
  const fb = f({ x: a + dx });
  const ms = (fb - fa) / dx;

  function arrastar(ev: React.PointerEvent<SVGSVGElement>) {
    if (ev.buttons !== 1 && ev.pointerType === "mouse") return;
    const r = ev.currentTarget.getBoundingClientRect();
    setA(Math.max(x[0], Math.min(x[1], Number(e.vx(ev.clientX - r.left).toFixed(2)))));
  }

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Arraste sobre o gráfico para mover o ponto. A inclinação da tangente é a derivada f′(x₀)."}
      controles={
        <div className="flex flex-col gap-3">
          <p className="font-mono text-sm">f(x) = {funcao} {erro && <span className="text-erro">({erro})</span>}</p>
          <GradeControles>
            <Deslizante rotulo="x₀" valor={a} min={x[0]} max={x[1]} passo={0.01} onChange={setA} cor="var(--aviso)" />
            {secante && <Deslizante rotulo="Δx (secante)" valor={dx} min={0.01} max={(x[1] - x[0]) / 3} passo={0.01} onChange={setDx} cor="var(--nivel-3)" />}
          </GradeControles>
          <Leituras>
            <Leitura rotulo="f(x₀)" valor={fmt(fa, 3)} />
            <Leitura rotulo="f′(x₀) = inclinação" valor={fmt(m, 3)} cor="var(--aviso)" />
            {secante && <Leitura rotulo="inclinação da secante" valor={fmt(ms, 3)} cor="var(--nivel-3)" />}
            <Leitura rotulo="a função está" valor={Math.abs(m) < 1e-3 ? "parada (máx./mín.?)" : m > 0 ? "crescendo" : "decrescendo"} />
          </Leituras>
        </div>
      }
    >
      <div ref={ref}>
        <svg
          width={largura}
          height={altura}
          className="block touch-none select-none"
          role="img"
          aria-label={`Gráfico de ${funcao} com reta tangente em x = ${fmt(a)}`}
          onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); arrastar(ev); }}
          onPointerMove={arrastar}
        >
          <defs><Recorte id={clip} e={e} /></defs>
          <Eixos e={e} />
          <g clipPath={`url(#${clip})`} fill="none" strokeLinecap="round">
            {mostrarDerivada && <path d={caminhoFuncao(e, (xx) => derivar(f, { x: xx }))} stroke="var(--nivel-1)" strokeWidth={2} strokeDasharray="6 5" />}
            <path d={caminhoFuncao(e, (xx) => f({ x: xx }))} stroke="var(--marca)" strokeWidth={2.5} />
            <path d={caminhoFuncao(e, tangente, x[0], x[1], 2)} stroke="var(--aviso)" strokeWidth={2} />
            {secante && (
              <>
                <path d={caminhoFuncao(e, (xx) => fa + ms * (xx - a), x[0], x[1], 2)} stroke="var(--nivel-3)" strokeWidth={1.75} strokeDasharray="5 4" />
                <circle cx={e.px(a + dx)} cy={e.py(fb)} r={5} fill="var(--nivel-3)" />
              </>
            )}
            <circle cx={e.px(a)} cy={e.py(fa)} r={7} fill="var(--aviso)" stroke="var(--superficie)" strokeWidth={2} />
          </g>
          {mostrarDerivada && <text x={e.px(x[0]) + 8} y={e.py(y[1]) + 16} fontSize={12} fill="var(--nivel-1)">f′(x) tracejada</text>}
        </svg>
      </div>
    </Quadro>
  );
}

/* ================================================================ AreaSobCurva */

/**
 * Integral definida como área sob a curva, aproximada por retângulos
 * (soma de Riemann). Aumente n para ver a soma se aproximar da integral.
 *
 * <AreaSobCurva funcao="x^2" a={0} b={2} x={[-1, 3]} y={[-1, 5]} />
 */
export function AreaSobCurva({
  titulo = "Área sob a curva",
  legenda,
  funcao,
  a = 0,
  b = 2,
  x = [-1, 4],
  y = [-1, 5],
  retangulos = 6,
}: {
  titulo?: string;
  legenda?: string;
  funcao: string;
  a?: number;
  b?: number;
  x?: Faixa;
  y?: Faixa;
  retangulos?: number;
}) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  const altura = alturaPara(largura);
  const e = criarEscala(largura, altura, x, y);
  const { f, erro } = useMemo(() => compilarSeguro(funcao), [funcao]);
  const [ini, setIni] = useState(a);
  const [fim, setFim] = useState(b);
  const [n, setN] = useState(retangulos);
  const [regra, setRegra] = useState<"esquerda" | "meio" | "direita">("meio");
  const clip = idSeguro(useId());

  const de = Math.min(ini, fim);
  const ate = Math.max(ini, fim);
  const h = (ate - de) / n;
  const desl = regra === "esquerda" ? 0 : regra === "meio" ? 0.5 : 1;
  const rets = Array.from({ length: n }, (_, i) => {
    const xi = de + i * h;
    return { xi, v: f({ x: xi + desl * h }) };
  });
  const soma = rets.reduce((s, r) => s + r.v * h, 0);
  const exata = integrar(f, {}, de, ate);
  const sinal = ini <= fim ? 1 : -1;

  let area = `M${e.px(de)},${e.py(0)}`;
  const passos = 120;
  for (let i = 0; i <= passos; i++) {
    const xx = de + ((ate - de) * i) / passos;
    area += `L${e.px(xx).toFixed(1)},${e.py(f({ x: xx })).toFixed(1)}`;
  }
  area += `L${e.px(ate)},${e.py(0)}Z`;

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "Mais retângulos → a soma se aproxima da integral. Área abaixo do eixo x conta como negativa."}
      controles={
        <div className="flex flex-col gap-3">
          <p className="font-mono text-sm">f(x) = {funcao} {erro && <span className="text-erro">({erro})</span>}</p>
          <GradeControles>
            <Deslizante rotulo="a (início)" valor={ini} min={x[0]} max={x[1]} passo={0.1} onChange={setIni} />
            <Deslizante rotulo="b (fim)" valor={fim} min={x[0]} max={x[1]} passo={0.1} onChange={setFim} />
            <Deslizante rotulo="n retângulos" valor={n} min={1} max={100} passo={1} onChange={setN} cor="var(--nivel-3)" />
            <Opcoes
              rotulo="Altura pelo ponto"
              valor={regra}
              onChange={setRegra}
              opcoes={[{ valor: "esquerda", rotulo: "esq." }, { valor: "meio", rotulo: "meio" }, { valor: "direita", rotulo: "dir." }]}
            />
          </GradeControles>
          <Leituras>
            <Leitura rotulo={`soma de ${n} retângulos`} valor={fmt(sinal * soma, 4)} cor="var(--nivel-3)" />
            <Leitura rotulo={`∫ de ${fmt(ini)} a ${fmt(fim)}`} valor={fmt(sinal * exata, 4)} cor="var(--nivel-1)" />
            <Leitura rotulo="erro" valor={fmt(Math.abs(soma - exata), 4)} />
          </Leituras>
        </div>
      }
    >
      <div ref={ref}>
        <svg width={largura} height={altura} className="block" role="img" aria-label={`Área sob ${funcao} de ${ini} a ${fim}`}>
          <defs><Recorte id={clip} e={e} /></defs>
          <Eixos e={e} />
          <g clipPath={`url(#${clip})`}>
            <path d={area} fill="var(--nivel-1)" opacity={0.18} />
            {rets.map((r, i) => (
              <rect
                key={i}
                x={e.px(r.xi)}
                width={Math.max(0.5, e.px(r.xi + h) - e.px(r.xi))}
                y={Math.min(e.py(r.v), e.py(0))}
                height={Math.abs(e.py(r.v) - e.py(0))}
                fill="var(--nivel-3)"
                fillOpacity={0.28}
                stroke="var(--nivel-3)"
                strokeWidth={n > 40 ? 0.5 : 1}
              />
            ))}
            <path d={caminhoFuncao(e, (xx) => f({ x: xx }))} fill="none" stroke="var(--marca)" strokeWidth={2.5} />
          </g>
        </svg>
      </div>
    </Quadro>
  );
}
