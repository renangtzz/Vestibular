"use client";

/**
 * Física: plano inclinado, lançamento de projéteis, circuitos, ondas e
 * óptica geométrica (lentes e espelhos esféricos).
 */
import { useId, useState } from "react";
import { BotaoPequeno, ControlesAnimacao, Deslizante, GradeControles, Leitura, Leituras, Opcoes, Quadro, useLargura, useRelogio } from "./base";
import { fmt } from "./expressao";
import { Eixos, criarEscala } from "./plano";

const idSeguro = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");

/** Seta SVG de (x1,y1) a (x2,y2). */
function Seta({ x1, y1, x2, y2, cor, rotulo, tracejada, espessura = 2.5 }: { x1: number; y1: number; x2: number; y2: number; cor: string; rotulo?: string; tracejada?: boolean; espessura?: number }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  if (L < 2) return null;
  const ux = dx / L;
  const uy = dy / L;
  const p = Math.min(10, L * 0.4);
  const ponta = `${x2},${y2} ${x2 - ux * p - uy * p * 0.5},${y2 - uy * p + ux * p * 0.5} ${x2 - ux * p + uy * p * 0.5},${y2 - uy * p - ux * p * 0.5}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2 - ux * p * 0.6} y2={y2 - uy * p * 0.6} stroke={cor} strokeWidth={espessura} strokeDasharray={tracejada ? "5 4" : undefined} strokeLinecap="round" />
      <polygon points={ponta} fill={cor} />
      {rotulo && (
        <text x={x2 + ux * 8 + (Math.abs(uy) > 0.7 ? 6 : 0)} y={y2 + uy * 10 + 4} fill={cor} fontSize={13} fontWeight={600} textAnchor={ux < -0.3 ? "end" : "start"}>
          {rotulo}
        </text>
      )}
    </g>
  );
}

/* ================================================================ PlanoInclinado */

/**
 * Bloco num plano inclinado com atrito. Mostra peso, normal, atrito e as
 * componentes do peso; toque em "Tocar" para soltar o bloco.
 *
 * <PlanoInclinado angulo={30} massa={2} atrito={0.3} />
 */
export function PlanoInclinado({
  titulo = "Plano inclinado",
  legenda,
  angulo = 30,
  massa = 2,
  atrito = 0.3,
  g = 9.8,
}: {
  titulo?: string;
  legenda?: string;
  angulo?: number;
  massa?: number;
  /** Coeficiente de atrito μ (o mesmo para estático e cinético, por simplicidade). */
  atrito?: number;
  g?: number;
}) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = Math.round(Math.min(380, Math.max(240, W * 0.55)));
  const [th, setTh] = useState(angulo);
  const [m, setM] = useState(massa);
  const [mu, setMu] = useState(atrito);
  const [comp, setComp] = useState(true);
  const rad = (th * Math.PI) / 180;
  const P = m * g;
  const Px = P * Math.sin(rad);
  const Py = P * Math.cos(rad);
  const N = Py;
  const fatMax = mu * N;
  const desliza = Px > fatMax + 1e-9;
  const Fat = desliza ? fatMax : Px;
  const a = desliza ? g * (Math.sin(rad) - mu * Math.cos(rad)) : 0;
  const Lm = 5; // comprimento da rampa em metros
  const bloco = 0.7; // tamanho do bloco em metros
  const tFim = desliza ? Math.sqrt((2 * (Lm - bloco)) / a) : 0;
  const rel = useRelogio({ autoIniciar: false, limite: desliza ? tFim : 0 });
  const t = Math.min(rel.t, tFim);
  const s = desliza ? 0.5 * a * t * t : 0;
  const v = a * t;

  const yb = H - 24;
  const xl = 64;
  const L = Math.min((W - xl - 24) / Math.cos(rad), (H - 24 - 110) / Math.max(Math.sin(rad), 0.05));
  const ppm = L / Lm;
  const B = { x: xl, y: yb - L * Math.sin(rad) };
  const C = { x: xl + L * Math.cos(rad), y: yb };
  const u = { x: Math.cos(rad), y: Math.sin(rad) };
  const n = { x: Math.sin(rad), y: -Math.cos(rad) };
  const bpx = bloco * ppm;
  const dist = (s + bloco / 2) * ppm;
  const cx = B.x + u.x * dist + n.x * (bpx / 2);
  const cy = B.y + u.y * dist + n.y * (bpx / 2);
  const k = 70 / (massa * g); // pixels por newton
  const corP = "var(--erro)";

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? `Ângulo crítico (começa a deslizar): θ = arctg μ = ${fmt((Math.atan(mu) * 180) / Math.PI, 1)}°.`}
      controles={
        <div className="flex flex-col gap-3">
          <GradeControles>
            <Deslizante rotulo="Ângulo θ" valor={th} min={0} max={70} passo={1} unidade="°" onChange={(x) => { setTh(x); rel.reiniciar(); }} />
            <Deslizante rotulo="Massa m" valor={m} min={0.5} max={10} passo={0.5} unidade="kg" onChange={(x) => { setM(x); rel.reiniciar(); }} />
            <Deslizante rotulo="Atrito μ" valor={mu} min={0} max={1} passo={0.01} onChange={(x) => { setMu(x); rel.reiniciar(); }} />
          </GradeControles>
          <Leituras>
            <Leitura rotulo="Peso P = mg" valor={`${fmt(P, 1)} N`} cor={corP} />
            <Leitura rotulo="Normal N = P·cos θ" valor={`${fmt(N, 1)} N`} cor="var(--marca)" />
            <Leitura rotulo={desliza ? "Atrito cinético μN" : "Atrito estático"} valor={`${fmt(Fat, 1)} N`} cor="var(--aviso)" />
            <Leitura rotulo="Aceleração" valor={desliza ? `${fmt(a, 2)} m/s²` : "0 (parado)"} cor="var(--nivel-1)" />
          </Leituras>
          <div className="flex flex-wrap items-center gap-2">
            {desliza ? <ControlesAnimacao {...rel} /> : <span className="text-sm text-texto-suave">O atrito segura o bloco: P·sen θ ≤ μ·N.</span>}
            <BotaoPequeno onClick={() => setComp(!comp)} ativo={comp}>Componentes do peso</BotaoPequeno>
            {desliza && rel.t > 0 && <span className="font-mono text-sm text-texto-suave">t = {fmt(t, 2)} s · v = {fmt(v, 2)} m/s</span>}
          </div>
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label={`Bloco de ${m} kg em plano inclinado de ${th} graus`}>
          <polygon points={`${xl},${yb} ${B.x},${B.y} ${C.x},${C.y}`} fill="var(--superficie-2)" stroke="var(--texto-fraco)" strokeWidth={1.5} />
          <line x1={0} x2={W} y1={yb} y2={yb} stroke="var(--texto-fraco)" strokeWidth={1.5} />
          <path d={`M${C.x - 34},${yb} A34,34 0 0 1 ${C.x - 34 * Math.cos(rad)},${yb - 34 * Math.sin(rad)}`} fill="none" stroke="var(--aviso)" />
          <text x={C.x - 50} y={yb - 6} fontSize={12} fill="var(--aviso)" textAnchor="end">{th}°</text>
          <g transform={`rotate(${th} ${cx} ${cy})`}>
            <rect x={cx - bpx / 2} y={cy - bpx / 2} width={bpx} height={bpx} rx={3} fill="var(--nivel-3)" fillOpacity={0.35} stroke="var(--nivel-3)" strokeWidth={2} />
            <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fill="var(--texto)">{fmt(m, 1)} kg</text>
          </g>
          <Seta x1={cx} y1={cy} x2={cx} y2={cy + P * k} cor={corP} rotulo="P" />
          <Seta x1={cx} y1={cy} x2={cx + n.x * N * k} y2={cy + n.y * N * k} cor="var(--marca)" rotulo="N" />
          {Fat > 0.01 && <Seta x1={cx} y1={cy} x2={cx - u.x * Fat * k} y2={cy - u.y * Fat * k} cor="var(--aviso)" rotulo="Fat" />}
          {comp && (
            <>
              <Seta x1={cx} y1={cy} x2={cx + u.x * Px * k} y2={cy + u.y * Px * k} cor={corP} rotulo="Px" tracejada espessura={1.75} />
              <Seta x1={cx} y1={cy} x2={cx - n.x * Py * k} y2={cy - n.y * Py * k} cor={corP} rotulo="Py" tracejada espessura={1.75} />
            </>
          )}
          <text x={W - 8} y={18} fontSize={12} textAnchor="end" fill="var(--texto-fraco)" fontFamily="var(--fonte-mono), monospace">rampa de {Lm} m · g = {fmt(g, 1)} m/s²</text>
        </svg>
      </div>
    </Quadro>
  );
}

/* ================================================================ Projetil */

/**
 * Lançamento oblíquo: escolha velocidade, ângulo e altura inicial.
 * "Fixar" guarda a trajetória para comparar (ex.: 30° × 60°).
 *
 * <Projetil velocidade={20} angulo={45} />
 */
export function Projetil({
  titulo = "Lançamento de projétil",
  legenda,
  velocidade = 20,
  angulo = 45,
  alturaInicial = 0,
  g = 9.8,
}: {
  titulo?: string;
  legenda?: string;
  velocidade?: number;
  angulo?: number;
  alturaInicial?: number;
  g?: number;
}) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = Math.round(Math.min(400, Math.max(240, W * 0.55)));
  const [v0, setV0] = useState(velocidade);
  const [th, setTh] = useState(angulo);
  const [h0, setH0] = useState(alturaInicial);
  const [fixadas, setFixadas] = useState<{ v0: number; th: number; h0: number }[]>([]);
  const rad = (th * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);
  const tVoo = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h0)) / g;
  const alcance = vx * tVoo;
  const hMax = h0 + (vy0 > 0 ? (vy0 * vy0) / (2 * g) : 0);
  const rel = useRelogio({ autoIniciar: false, limite: tVoo });
  const t = Math.min(rel.t, tVoo);

  // Escala cobre a trajetória atual e as fixadas (arredondada para cima).
  const medidas = [{ v0, th, h0 }, ...fixadas].map((f) => {
    const r = (f.th * Math.PI) / 180;
    const ay = f.v0 * Math.sin(r);
    const tv = (ay + Math.sqrt(ay * ay + 2 * g * f.h0)) / g;
    return { x: f.v0 * Math.cos(r) * tv, y: f.h0 + (ay * ay) / (2 * g) };
  });
  const arred = (v: number) => { const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / (p / 2)) * (p / 2); };
  const xMax = arred(Math.max(10, ...medidas.map((m) => m.x)) * 1.08);
  const yMax = arred(Math.max(5, ...medidas.map((m) => m.y)) * 1.25);
  const e = criarEscala(W, H, [0, xMax], [0, yMax], { esq: 40, dir: 14, topo: 14, base: 28 });
  const traj = (V: number, T: number, h: number) => {
    const r = (T * Math.PI) / 180;
    const ax = V * Math.cos(r);
    const ay = V * Math.sin(r);
    const tv = (ay + Math.sqrt(ay * ay + 2 * g * h)) / g;
    let d = "";
    for (let i = 0; i <= 80; i++) {
      const tt = (tv * i) / 80;
      d += `${i ? "L" : "M"}${e.px(ax * tt).toFixed(1)},${e.py(h + ay * tt - (g * tt * tt) / 2).toFixed(1)}`;
    }
    return d;
  };
  const x = vx * t;
  const y = h0 + vy0 * t - (g * t * t) / 2;
  const vy = vy0 - g * t;
  const kv = 2.2;

  return (
    <Quadro
      titulo={titulo}
      legenda={legenda ?? "A velocidade horizontal (azul) não muda; a vertical (verde) diminui g a cada segundo e troca de sentido no ponto mais alto."}
      controles={
        <div className="flex flex-col gap-3">
          <GradeControles>
            <Deslizante rotulo="Velocidade v₀" valor={v0} min={1} max={40} passo={0.5} unidade="m/s" onChange={(z) => { setV0(z); rel.reiniciar(); }} />
            <Deslizante rotulo="Ângulo θ" valor={th} min={0} max={90} passo={1} unidade="°" onChange={(z) => { setTh(z); rel.reiniciar(); }} />
            <Deslizante rotulo="Altura inicial" valor={h0} min={0} max={30} passo={0.5} unidade="m" onChange={(z) => { setH0(z); rel.reiniciar(); }} />
          </GradeControles>
          <Leituras>
            <Leitura rotulo="Alcance" valor={`${fmt(alcance, 1)} m`} cor="var(--nivel-1)" />
            <Leitura rotulo="Altura máxima" valor={`${fmt(hMax, 1)} m`} cor="var(--nivel-3)" />
            <Leitura rotulo="Tempo de voo" valor={`${fmt(tVoo, 2)} s`} />
            <Leitura rotulo="t agora" valor={`${fmt(t, 2)} s`} />
          </Leituras>
          <div className="flex flex-wrap gap-2">
            <ControlesAnimacao {...rel} />
            <BotaoPequeno onClick={() => setFixadas((f) => [...f.slice(-3), { v0, th, h0 }])}>Fixar trajetória</BotaoPequeno>
            {fixadas.length > 0 && <BotaoPequeno onClick={() => setFixadas([])}>Limpar</BotaoPequeno>}
          </div>
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label={`Projétil lançado a ${v0} m/s e ${th} graus; alcance ${fmt(alcance, 1)} m`}>
          <Eixos e={e} rotuloX="x (m)" rotuloY="y (m)" />
          {fixadas.map((f, i) => (
            <g key={i}>
              <path d={traj(f.v0, f.th, f.h0)} fill="none" stroke="var(--texto-fraco)" strokeWidth={1.5} strokeDasharray="4 4" />
            </g>
          ))}
          <path d={traj(v0, th, h0)} fill="none" stroke="var(--marca)" strokeWidth={1.5} strokeDasharray="2 5" opacity={0.7} />
          {rel.t > 0 && (
            <path
              d={(() => {
                let d = "";
                for (let i = 0; i <= 60; i++) {
                  const tt = (t * i) / 60;
                  d += `${i ? "L" : "M"}${e.px(vx * tt).toFixed(1)},${e.py(h0 + vy0 * tt - (g * tt * tt) / 2).toFixed(1)}`;
                }
                return d;
              })()}
              fill="none"
              stroke="var(--marca)"
              strokeWidth={2.5}
            />
          )}
          <line x1={e.px(0)} y1={e.py(h0)} x2={e.px(0) + 34 * Math.cos(rad)} y2={e.py(h0) - 34 * Math.sin(rad)} stroke="var(--aviso)" strokeWidth={4} strokeLinecap="round" />
          <circle cx={e.px(x)} cy={e.py(y)} r={7} fill="var(--aviso)" stroke="var(--superficie)" strokeWidth={2} />
          <Seta x1={e.px(x)} y1={e.py(y)} x2={e.px(x) + vx * kv} y2={e.py(y)} cor="var(--marca)" rotulo="vx" espessura={2} />
          <Seta x1={e.px(x)} y1={e.py(y)} x2={e.px(x)} y2={e.py(y) - vy * kv} cor="var(--nivel-1)" rotulo="vy" espessura={2} />
          {vy0 > 0 && <circle cx={e.px(vx * (vy0 / g))} cy={e.py(hMax)} r={3} fill="var(--nivel-3)" />}
        </svg>
      </div>
    </Quadro>
  );
}

/* ================================================================ Circuito */

function pontoNoCaminho(pts: [number, number][], d: number): [number, number] {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segs.reduce((s, x) => s + x, 0);
  let r = ((d % total) + total) % total;
  for (let i = 0; i < segs.length; i++) {
    if (r <= segs[i]) {
      const f = segs[i] ? r / segs[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    }
    r -= segs[i];
  }
  return pts[0];
}
const comprimento = (pts: [number, number][]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** Resistor em zigue-zague, horizontal ou vertical, centrado em (x, y). */
function Resistor({ x, y, vertical, rotulo, cor }: { x: number; y: number; vertical?: boolean; rotulo: string; cor: string }) {
  const L = 44;
  const pts: string[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = -L / 2 + (L * i) / 8;
    const b = i === 0 || i === 8 ? 0 : i % 2 ? -7 : 7;
    pts.push(vertical ? `${x + b},${y + a}` : `${x + a},${y + b}`);
  }
  return (
    <g>
      <polyline points={pts.join(" ")} fill="none" stroke={cor} strokeWidth={2.5} strokeLinejoin="round" />
      <text x={vertical ? x + 14 : x} y={vertical ? y + 4 : y - 14} fontSize={12} fill={cor} textAnchor={vertical ? "start" : "middle"} fontWeight={600}>{rotulo}</text>
    </g>
  );
}

/**
 * Circuito com bateria e resistores em série ou em paralelo. As bolinhas
 * representam a corrente (convencional): quanto mais rápidas, maior a corrente.
 *
 * <Circuito tipo="paralelo" tensao={12} resistores={[10, 20, 30]} />
 */
export function Circuito({
  titulo,
  legenda,
  tipo = "serie",
  tensao = 12,
  resistores = [10, 20, 30],
  trocarTipo = true,
}: {
  titulo?: string;
  legenda?: string;
  tipo?: "serie" | "paralelo";
  tensao?: number;
  /** 1 a 4 resistores, em ohms. */
  resistores?: number[];
  trocarTipo?: boolean;
}) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = 260;
  const [modo, setModo] = useState(tipo);
  const [V, setV] = useState(tensao);
  const [R, setR] = useState(resistores.slice(0, 4));
  const rel = useRelogio();
  const cores = ["var(--nivel-1)", "var(--nivel-3)", "var(--aviso)", "#38c6d9"];

  const Req = modo === "serie" ? R.reduce((s, r) => s + r, 0) : 1 / R.reduce((s, r) => s + 1 / r, 0);
  const I = V / Req;
  const ramos = R.map((r) => (modo === "serie" ? { i: I, v: I * r } : { i: V / r, v: V }));

  const x0 = 50;
  const x1 = W - 30;
  const yT = 40;
  const yB = H - 40;
  const yM = (yT + yB) / 2;
  const vel = 26; // px/s por ampere

  let caminhos: { pts: [number, number][]; i: number }[];
  let desenho: React.ReactNode;
  if (modo === "serie") {
    const pts: [number, number][] = [[x0, yM - 12], [x0, yT], [x1, yT], [x1, yB], [x0, yB], [x0, yM + 12]];
    caminhos = [{ pts, i: I }];
    const passo = (x1 - x0) / (R.length + 1);
    desenho = (
      <>
        <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--texto-fraco)" strokeWidth={2} />
        {R.map((r, k) => (
          <g key={k}>
            <rect x={x0 + passo * (k + 1) - 24} y={yT - 10} width={48} height={20} fill="var(--superficie)" />
            <Resistor x={x0 + passo * (k + 1)} y={yT} rotulo={`R${k + 1} = ${fmt(r, 0)} Ω`} cor={cores[k]} />
          </g>
        ))}
      </>
    );
  } else {
    const passo = (x1 - x0 - 40) / R.length;
    caminhos = R.map((_, k) => {
      const xr = x0 + 40 + passo * (k + 0.5);
      return { pts: [[x0, yM - 12], [x0, yT], [xr, yT], [xr, yB], [x0, yB], [x0, yM + 12]] as [number, number][], i: ramos[k].i };
    });
    const xUlt = x0 + 40 + passo * (R.length - 0.5);
    desenho = (
      <>
        <polyline points={`${x0},${yM - 12} ${x0},${yT} ${xUlt},${yT}`} fill="none" stroke="var(--texto-fraco)" strokeWidth={2} />
        <polyline points={`${x0},${yM + 12} ${x0},${yB} ${xUlt},${yB}`} fill="none" stroke="var(--texto-fraco)" strokeWidth={2} />
        {R.map((r, k) => {
          const xr = x0 + 40 + passo * (k + 0.5);
          return (
            <g key={k}>
              <line x1={xr} x2={xr} y1={yT} y2={yB} stroke="var(--texto-fraco)" strokeWidth={2} />
              <rect x={xr - 10} y={yM - 24} width={20} height={48} fill="var(--superficie)" />
              <Resistor x={xr} y={yM} vertical rotulo={`R${k + 1}`} cor={cores[k]} />
              <circle cx={xr} cy={yT} r={3.5} fill="var(--texto-fraco)" />
              <circle cx={xr} cy={yB} r={3.5} fill="var(--texto-fraco)" />
            </g>
          );
        })}
      </>
    );
  }

  return (
    <Quadro
      titulo={titulo ?? (modo === "serie" ? "Resistores em série" : "Resistores em paralelo")}
      legenda={
        legenda ??
        (modo === "serie"
          ? "Em série a corrente é a mesma em todos; a tensão se divide. Req = R1 + R2 + …"
          : "Em paralelo a tensão é a mesma em todos; a corrente se divide. 1/Req = 1/R1 + 1/R2 + …")
      }
      controles={
        <div className="flex flex-col gap-3">
          {trocarTipo && (
            <Opcoes valor={modo} onChange={setModo} opcoes={[{ valor: "serie", rotulo: "Série" }, { valor: "paralelo", rotulo: "Paralelo" }]} />
          )}
          <GradeControles>
            <Deslizante rotulo="Tensão da bateria" valor={V} min={1} max={24} passo={0.5} unidade="V" onChange={setV} />
            {R.map((r, k) => (
              <Deslizante key={k} rotulo={`R${k + 1}`} valor={r} min={1} max={100} passo={1} unidade="Ω" cor={cores[k]} onChange={(x) => setR((a) => a.map((y, j) => (j === k ? x : y)))} />
            ))}
          </GradeControles>
          <Leituras>
            <Leitura rotulo="Resistência equivalente" valor={`${fmt(Req, 2)} Ω`} />
            <Leitura rotulo="Corrente total I = V/Req" valor={`${fmt(I, 3)} A`} cor="var(--marca)" />
            <Leitura rotulo="Potência total P = V·I" valor={`${fmt(V * I, 2)} W`} />
          </Leituras>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-texto-fraco"><th className="py-1 pr-3 font-normal">Resistor</th><th className="pr-3 font-normal">Tensão (V)</th><th className="pr-3 font-normal">Corrente (A)</th><th className="font-normal">Potência (W)</th></tr></thead>
              <tbody className="font-mono tabular-nums">
                {R.map((r, k) => (
                  <tr key={k} className="border-t border-borda">
                    <td className="py-1 pr-3" style={{ color: cores[k] }}>R{k + 1} = {fmt(r, 0)} Ω</td>
                    <td className="pr-3">{fmt(ramos[k].v, 2)}</td>
                    <td className="pr-3">{fmt(ramos[k].i, 3)}</td>
                    <td>{fmt(ramos[k].v * ramos[k].i, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ControlesAnimacao {...rel} />
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label={`Circuito em ${modo === "serie" ? "série" : "paralelo"}, ${V} volts, corrente total ${fmt(I, 2)} ampères`}>
          {desenho}
          {/* bateria */}
          <rect x={x0 - 20} y={yM - 12} width={40} height={24} fill="var(--superficie)" />
          <line x1={x0 - 16} x2={x0 + 16} y1={yM - 8} y2={yM - 8} stroke="var(--texto)" strokeWidth={2.5} />
          <line x1={x0 - 8} x2={x0 + 8} y1={yM + 8} y2={yM + 8} stroke="var(--texto)" strokeWidth={4} />
          <line x1={x0} x2={x0} y1={yM - 12} y2={yM - 8} stroke="var(--texto-fraco)" strokeWidth={2} />
          <line x1={x0} x2={x0} y1={yM + 8} y2={yM + 12} stroke="var(--texto-fraco)" strokeWidth={2} />
          <text x={x0 - 22} y={yM - 6} fontSize={12} fill="var(--texto)" textAnchor="end">+</text>
          <text x={x0 - 22} y={yM + 14} fontSize={12} fill="var(--texto)" textAnchor="end">−</text>
          <text x={x0 + 22} y={yM + 4} fontSize={12} fill="var(--texto)">{fmt(V, 1)} V</text>
          {/* corrente */}
          {caminhos.map((c, k) => {
            const Lc = comprimento(c.pts);
            const qtd = Math.max(4, Math.round(Lc / 34));
            const desl = rel.t * vel * c.i;
            return (
              <g key={k} fill={modo === "serie" ? "var(--marca)" : cores[k]}>
                {Array.from({ length: qtd }, (_, j) => {
                  const [px, py] = pontoNoCaminho(c.pts, desl + (Lc * j) / qtd);
                  return <circle key={j} cx={px} cy={py} r={3.2} />;
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </Quadro>
  );
}

/* ================================================================ Onda */

/**
 * Onda transversal y = A·sen(2π(x/λ − f·t)). Com `superposicao`, aparece uma
 * segunda onda e a soma das duas (interferência).
 *
 * <Onda amplitude={1} comprimento={4} frequencia={0.5} superposicao />
 */
export function Onda({
  titulo,
  legenda,
  amplitude = 1,
  comprimento: lambda0 = 4,
  frequencia = 0.5,
  superposicao = false,
}: {
  titulo?: string;
  legenda?: string;
  amplitude?: number;
  /** Comprimento de onda λ, em metros. */
  comprimento?: number;
  /** Frequência f, em hertz. */
  frequencia?: number;
  superposicao?: boolean;
}) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = Math.round(Math.min(320, Math.max(200, W * 0.45)));
  const [A, setA] = useState(amplitude);
  const [lam, setLam] = useState(lambda0);
  const [f, setF] = useState(frequencia);
  const [A2, setA2] = useState(amplitude);
  const [lam2, setLam2] = useState(lambda0);
  const [fase, setFase] = useState(0);
  const rel = useRelogio();
  const t = rel.t;
  const Xmax = 12;
  const ymax = superposicao ? 2.4 * Math.max(amplitude, 1) : 1.6 * Math.max(amplitude, 1);
  const e = criarEscala(W, H, [0, Xmax], [-ymax, ymax]);
  const y1 = (x: number) => A * Math.sin(2 * Math.PI * (x / lam - f * t));
  const y2 = (x: number) => A2 * Math.sin(2 * Math.PI * (x / lam2 - f * (lam2 / lam) * t) + (fase * Math.PI) / 180);
  const cam = (fn: (x: number) => number) => {
    let d = "";
    for (let i = 0; i <= 300; i++) {
      const x = (Xmax * i) / 300;
      d += `${i ? "L" : "M"}${e.px(x).toFixed(1)},${e.py(fn(x)).toFixed(1)}`;
    }
    return d;
  };
  const xp = 2; // partícula marcada
  const clip = idSeguro(useId());

  return (
    <Quadro
      titulo={titulo ?? (superposicao ? "Superposição de ondas" : "Onda numa corda")}
      legenda={legenda ?? "O ponto laranja só sobe e desce: a onda transporta energia, não matéria. v = λ·f."}
      controles={
        <div className="flex flex-col gap-3">
          <GradeControles>
            <Deslizante rotulo="Amplitude A" valor={A} min={0} max={2} passo={0.05} unidade="m" onChange={setA} cor="var(--marca)" />
            <Deslizante rotulo="Comprimento de onda λ" valor={lam} min={1} max={12} passo={0.1} unidade="m" onChange={setLam} cor="var(--marca)" />
            <Deslizante rotulo="Frequência f" valor={f} min={0.05} max={2} passo={0.05} unidade="Hz" onChange={setF} cor="var(--marca)" />
            {superposicao && (
              <>
                <Deslizante rotulo="Amplitude A₂" valor={A2} min={0} max={2} passo={0.05} unidade="m" onChange={setA2} cor="var(--nivel-3)" />
                <Deslizante rotulo="λ₂" valor={lam2} min={1} max={12} passo={0.1} unidade="m" onChange={setLam2} cor="var(--nivel-3)" />
                <Deslizante rotulo="Defasagem" valor={fase} min={0} max={360} passo={5} unidade="°" onChange={setFase} cor="var(--nivel-3)" />
              </>
            )}
          </GradeControles>
          <Leituras>
            <Leitura rotulo="Velocidade v = λf" valor={`${fmt(lam * f, 2)} m/s`} cor="var(--nivel-1)" />
            <Leitura rotulo="Período T = 1/f" valor={`${fmt(1 / f, 2)} s`} />
            {superposicao && <Leitura rotulo="Interferência" valor={lam === lam2 ? (fase % 360 === 0 ? "construtiva" : fase % 360 === 180 ? "destrutiva" : "parcial") : "batimento/mista"} />}
          </Leituras>
          <ControlesAnimacao {...rel} />
        </div>
      }
    >
      <div ref={ref}>
        <svg width={W} height={H} className="block" role="img" aria-label="Animação de onda">
          <defs>
            <clipPath id={clip}><rect x={e.px(0)} y={0} width={e.px(Xmax) - e.px(0)} height={H} /></clipPath>
          </defs>
          <Eixos e={e} rotuloX="x (m)" rotuloY="y (m)" grade={false} />
          <g clipPath={`url(#${clip})`} fill="none">
            {superposicao && (
              <>
                <path d={cam(y1)} stroke="var(--marca)" strokeWidth={1.5} opacity={0.65} strokeDasharray="5 4" />
                <path d={cam(y2)} stroke="var(--nivel-3)" strokeWidth={1.5} opacity={0.65} strokeDasharray="5 4" />
                <path d={cam((x) => y1(x) + y2(x))} stroke="var(--nivel-1)" strokeWidth={3} />
              </>
            )}
            {!superposicao && <path d={cam(y1)} stroke="var(--marca)" strokeWidth={3} />}
            {!superposicao && lam < Xmax - 1 && (
              <g stroke="var(--aviso)" strokeWidth={1.25}>
                {(() => {
                  // marca um λ entre duas cristas
                  const c0 = (((0.25 + f * t) % 1) + 1) % 1 * lam;
                  const xa = c0 < 0.3 ? c0 + lam : c0;
                  const ya = e.py(A) - 10;
                  return (
                    <>
                      <line x1={e.px(xa)} x2={e.px(xa + lam)} y1={ya} y2={ya} />
                      <line x1={e.px(xa)} x2={e.px(xa)} y1={ya - 5} y2={ya + 5} />
                      <line x1={e.px(xa + lam)} x2={e.px(xa + lam)} y1={ya - 5} y2={ya + 5} />
                      <text x={e.px(xa + lam / 2)} y={ya - 6} fill="var(--aviso)" stroke="none" fontSize={13} textAnchor="middle">λ</text>
                    </>
                  );
                })()}
              </g>
            )}
            <circle cx={e.px(xp)} cy={e.py(superposicao ? y1(xp) + y2(xp) : y1(xp))} r={6} fill="var(--aviso)" />
          </g>
        </svg>
      </div>
    </Quadro>
  );
}

/* ================================================================ Optica */

type TipoOptico = "convergente" | "divergente" | "concavo" | "convexo";
const NOME_OPTICO: Record<TipoOptico, string> = {
  convergente: "Lente convergente",
  divergente: "Lente divergente",
  concavo: "Espelho côncavo",
  convexo: "Espelho convexo",
};

/**
 * Lentes e espelhos esféricos: arraste o objeto (ou use os controles) e veja
 * os raios notáveis e a imagem. Equação de Gauss 1/f = 1/p + 1/p′.
 *
 * <Optica tipo="convergente" foco={10} distancia={25} trocar />
 */
export function Optica({
  titulo,
  legenda,
  tipo = "convergente",
  foco = 10,
  distancia = 25,
  alturaObjeto = 6,
  trocar = true,
}: {
  titulo?: string;
  legenda?: string;
  tipo?: TipoOptico;
  /** Distância focal em cm (valor positivo; o sinal vem do tipo). */
  foco?: number;
  /** Distância do objeto p, em cm. */
  distancia?: number;
  alturaObjeto?: number;
  trocar?: boolean;
}) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const H = Math.round(Math.min(380, Math.max(240, W * 0.55)));
  const [tp, setTp] = useState<TipoOptico>(tipo);
  const [fAbs, setFAbs] = useState(Math.abs(foco));
  const [p, setP] = useState(distancia);
  const [o, setO] = useState(alturaObjeto);
  const espelho = tp === "concavo" || tp === "convexo";
  const f = tp === "convergente" || tp === "concavo" ? fAbs : -fAbs;
  const quaseFoco = Math.abs(p - f) < 0.05;
  const pl = quaseFoco ? Infinity : (p * f) / (p - f); // p′
  const A = -pl / p;
  const i = A * o;
  const real = pl > 0;

  const X = W < 520 ? 45 : 60;
  const Y = (X * H) / W;
  const e = criarEscala(W, H, [-X, X], [-Y, Y], { esq: 0, dir: 0, topo: 0, base: 0 });
  // Coordenadas "de lente"; em espelho, o lado direito é rebatido para a esquerda.
  const rx = (x: number, saida: boolean) => (espelho && saida ? -x : x);
  const linha = (x1: number, y1: number, x2: number, y2: number, saida: boolean, tracejada = false, cor = "var(--aviso)") => (
    <line x1={e.px(rx(x1, saida))} y1={e.py(y1)} x2={e.px(rx(x2, saida))} y2={e.py(y2)} stroke={cor} strokeWidth={tracejada ? 1.25 : 1.75} strokeDasharray={tracejada ? "4 4" : undefined} />
  );
  // raio que sai da lente em (0, y0) e passa por (xa, ya): estende até a borda
  const raioSaida = (y0: number, xa: number, ya: number, cor: string) => {
    const m = (ya - y0) / xa;
    const xFim = X * 1.1;
    return (
      <g key={`${y0}-${xa}`}>
        {linha(0, y0, xFim, y0 + m * xFim, true, false, cor)}
        {!real && !quaseFoco && linha(0, y0, pl, i, true, true, cor)}
      </g>
    );
  };
  const raios: React.ReactNode[] = [];
  // 1) paralelo ao eixo → passa pelo foco (ou parece vir dele)
  raios.push(<g key="r1">{linha(-p, o, 0, o, false, false, "var(--aviso)")}{raioSaida(o, f, 0, "var(--aviso)")}</g>);
  // 2) pelo centro óptico (lente) / vértice (espelho): não desvia (lente) ou reflete simétrico
  raios.push(<g key="r2">{linha(-p, o, 0, 0, false, false, "var(--nivel-1)")}{raioSaida(0, p, -o, "var(--nivel-1)")}</g>);
  // 3) na direção do foco do lado do objeto → sai paralelo
  if (Math.abs(p - f) > 0.5) {
    const y0 = (-o * f) / (p - f);
    if (Math.abs(y0) < Y * 1.5) {
      raios.push(<g key="r3">{linha(-p, o, 0, y0, false, false, "var(--nivel-3)")}{linha(0, y0, X * 1.1, y0, true, false, "var(--nivel-3)")}{!real && linha(0, y0, pl, y0, true, true, "var(--nivel-3)")}</g>);
    }
  }

  const seta = (x: number, h: number, cor: string, tracejada: boolean) => (
    <g stroke={cor} fill={cor}>
      <line x1={e.px(x)} x2={e.px(x)} y1={e.py(0)} y2={e.py(h)} strokeWidth={3} strokeDasharray={tracejada ? "4 3" : undefined} />
      <polygon points={`${e.px(x)},${e.py(h)} ${e.px(x) - 6},${e.py(h) + (h > 0 ? 10 : -10)} ${e.px(x) + 6},${e.py(h) + (h > 0 ? 10 : -10)}`} stroke="none" />
    </g>
  );
  const xImg = rx(pl, true);
  const ladoFoco = espelho ? -f : f;

  function arrastar(ev: React.PointerEvent<SVGSVGElement>) {
    if (ev.buttons !== 1 && ev.pointerType === "mouse") return;
    const r = ev.currentTarget.getBoundingClientRect();
    const x = e.vx(ev.clientX - r.left);
    if (x < -1) setP(Math.round(Math.min(X - 2, -x) * 2) / 2);
  }

  return (
    <Quadro
      titulo={titulo ?? NOME_OPTICO[tp]}
      legenda={legenda ?? "Arraste o objeto (seta azul) pelo eixo. Linhas tracejadas são prolongamentos: indicam imagem virtual."}
      controles={
        <div className="flex flex-col gap-3">
          {trocar && <Opcoes valor={tp} onChange={setTp} opcoes={(Object.keys(NOME_OPTICO) as TipoOptico[]).map((k) => ({ valor: k, rotulo: NOME_OPTICO[k] }))} />}
          <GradeControles>
            <Deslizante rotulo="Distância do objeto p" valor={p} min={1} max={58} passo={0.5} unidade="cm" onChange={setP} cor="var(--marca)" />
            <Deslizante rotulo="Distância focal |f|" valor={fAbs} min={4} max={25} passo={0.5} unidade="cm" onChange={setFAbs} />
            <Deslizante rotulo="Altura do objeto" valor={o} min={1} max={Math.floor(Y * 0.8)} passo={0.5} unidade="cm" onChange={setO} />
          </GradeControles>
          <Leituras>
            <Leitura rotulo="p′ (Gauss)" valor={quaseFoco ? "∞ (imagem imprópria)" : `${fmt(pl, 1)} cm`} cor="var(--nivel-1)" />
            <Leitura rotulo="Aumento A = −p′/p" valor={quaseFoco ? "—" : fmt(A, 2)} />
            <Leitura rotulo="Altura da imagem" valor={quaseFoco ? "—" : `${fmt(i, 1)} cm`} />
            <Leitura
              rotulo="Imagem"
              valor={quaseFoco ? "no infinito" : `${real ? "real" : "virtual"}, ${A < 0 ? "invertida" : "direita"}, ${Math.abs(A) > 1.02 ? "maior" : Math.abs(A) < 0.98 ? "menor" : "igual"}`}
              cor="var(--nivel-3)"
            />
          </Leituras>
        </div>
      }
    >
      <div ref={ref}>
        <svg
          width={W}
          height={H}
          className="block touch-none select-none"
          role="img"
          aria-label={`${NOME_OPTICO[tp]}: objeto a ${p} cm, foco ${fAbs} cm`}
          onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); arrastar(ev); }}
          onPointerMove={arrastar}
        >
          <line x1={0} x2={W} y1={e.py(0)} y2={e.py(0)} stroke="var(--texto-fraco)" strokeWidth={1} />
          {/* lente/espelho */}
          {espelho ? (
            <path
              d={`M${e.px(tp === "concavo" ? -2.5 : 2.5)},${e.py(Y * 0.85)} Q${e.px(tp === "concavo" ? 2.5 : -2.5)},${e.py(0)} ${e.px(tp === "concavo" ? -2.5 : 2.5)},${e.py(-Y * 0.85)}`}
              fill="none"
              stroke="var(--marca)"
              strokeWidth={3.5}
            />
          ) : (
            <g stroke="var(--marca)" strokeWidth={2.5} fill="var(--marca)">
              <line x1={e.px(0)} x2={e.px(0)} y1={e.py(Y * 0.85)} y2={e.py(-Y * 0.85)} />
              {tp === "convergente" ? (
                <>
                  <polygon points={`${e.px(0)},${e.py(Y * 0.85) - 2} ${e.px(0) - 7},${e.py(Y * 0.85) + 10} ${e.px(0) + 7},${e.py(Y * 0.85) + 10}`} />
                  <polygon points={`${e.px(0)},${e.py(-Y * 0.85) + 2} ${e.px(0) - 7},${e.py(-Y * 0.85) - 10} ${e.px(0) + 7},${e.py(-Y * 0.85) - 10}`} />
                </>
              ) : (
                <>
                  <polygon points={`${e.px(0)},${e.py(Y * 0.85) + 10} ${e.px(0) - 7},${e.py(Y * 0.85) - 2} ${e.px(0) + 7},${e.py(Y * 0.85) - 2}`} />
                  <polygon points={`${e.px(0)},${e.py(-Y * 0.85) - 10} ${e.px(0) - 7},${e.py(-Y * 0.85) + 2} ${e.px(0) + 7},${e.py(-Y * 0.85) + 2}`} />
                </>
              )}
            </g>
          )}
          {/* focos e centros */}
          <g fill="var(--texto)" fontSize={12}>
            {[ladoFoco, espelho ? null : -f].filter((x): x is number => x !== null).map((x, k) => (
              <g key={k}>
                <circle cx={e.px(x)} cy={e.py(0)} r={3.5} />
                <text x={e.px(x)} y={e.py(0) + 16} textAnchor="middle">{k === 0 ? (espelho ? "F" : "F′") : "F"}</text>
              </g>
            ))}
            {espelho && (
              <g>
                <circle cx={e.px(2 * ladoFoco)} cy={e.py(0)} r={3.5} />
                <text x={e.px(2 * ladoFoco)} y={e.py(0) + 16} textAnchor="middle">C</text>
              </g>
            )}
            {!espelho && [2 * f, -2 * f].map((x, k) => (
              <g key={`a${k}`} opacity={0.6}>
                <circle cx={e.px(x)} cy={e.py(0)} r={2.5} />
                <text x={e.px(x)} y={e.py(0) + 16} textAnchor="middle">{k === 0 ? "A′" : "A"}</text>
              </g>
            ))}
          </g>
          {raios}
          {seta(-p, o, "var(--marca)", false)}
          {!quaseFoco && Math.abs(xImg) < X * 1.2 && seta(xImg, i, "var(--nivel-1)", !real)}
          <text x={e.px(-p)} y={e.py(o) - 8} fontSize={12} fill="var(--marca)" textAnchor="middle">objeto</text>
          {!quaseFoco && Math.abs(xImg) < X && <text x={e.px(xImg)} y={e.py(i) + (i > 0 ? -8 : 18)} fontSize={12} fill="var(--nivel-1)" textAnchor="middle">imagem</text>}
        </svg>
      </div>
    </Quadro>
  );
}
