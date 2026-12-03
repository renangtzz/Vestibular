/**
 * Leitor de expressões matemáticas em texto, para os gráficos das aulas.
 * As aulas (MDX) são renderizadas no servidor e não podem passar funções
 * para componentes do navegador, então as funções chegam como texto:
 *
 *   compilar("a*x^2 + b*x + c")({ x: 2, a: 1, b: 0, c: -1 }) // 3
 *
 * Aceita: + - * / ^, parênteses, multiplicação implícita (2x, 3(x+1), 2sen(x)),
 * constantes pi, π, e, e as funções sin/sen, cos, tan/tg, asin, acos, atan,
 * sqrt/raiz, cbrt, abs, ln, log (base 10), log2, exp, floor, ceil, round,
 * sign, min, max. Não executa nenhum código: só faz contas.
 */

export type Variaveis = Record<string, number>;
export type Funcao = (v: Variaveis) => number;

const FUNCOES: Record<string, (...a: number[]) => number> = {
  sin: Math.sin, sen: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan,
  asin: Math.asin, arcsen: Math.asin, acos: Math.acos, arccos: Math.acos,
  atan: Math.atan, arctg: Math.atan,
  sqrt: Math.sqrt, raiz: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
  ln: Math.log, log: Math.log10, log2: Math.log2, exp: Math.exp,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign,
  min: Math.min, max: Math.max,
};
const CONSTANTES: Record<string, number> = { pi: Math.PI, "π": Math.PI, e: Math.E };

type Token = { t: "num"; v: number } | { t: "id"; v: string } | { t: "op"; v: string };

function tokenizar(s: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      out.push({ t: "num", v: Number(s.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[a-zA-Zπ_]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z0-9π_]/.test(s[j])) j++;
      out.push({ t: "id", v: s.slice(i, j) });
      i = j;
      continue;
    }
    if ("+-*/^(),·×−".includes(c)) {
      const v = c === "·" || c === "×" ? "*" : c === "−" ? "-" : c;
      out.push({ t: "op", v });
      i++;
      continue;
    }
    throw new Error(`Caractere inesperado "${c}" na expressão "${s}"`);
  }
  return out;
}

/**
 * Separa identificadores colados como "ax" em "a" * "x" quando "ax" não é
 * função, constante nem variável conhecida.
 */
function separar(id: string, conhecidas: Set<string>): string[] {
  if (id in FUNCOES || id in CONSTANTES || conhecidas.has(id) || id.length === 1) return [id];
  const partes: string[] = [];
  let resto = id;
  while (resto.length) {
    let achou = "";
    for (let n = resto.length; n > 0; n--) {
      const pedaco = resto.slice(0, n);
      if (pedaco in FUNCOES || pedaco in CONSTANTES || conhecidas.has(pedaco)) { achou = pedaco; break; }
    }
    if (!achou) achou = resto[0];
    partes.push(achou);
    resto = resto.slice(achou.length);
  }
  return partes;
}

export function compilar(expr: string, conhecidas: string[] = ["x"]): Funcao {
  const conj = new Set(conhecidas);
  const brutos = tokenizar(expr);
  const tk: Token[] = [];
  for (const b of brutos) {
    if (b.t === "id") separar(b.v, conj).forEach((v) => tk.push({ t: "id", v }));
    else tk.push(b);
  }
  let p = 0;
  const ver = () => tk[p];
  const eh = (v: string) => tk[p]?.t === "op" && tk[p].v === v;
  const comer = (v: string) => {
    if (!eh(v)) throw new Error(`Esperava "${v}" na expressão "${expr}"`);
    p++;
  };

  function soma(): Funcao {
    let esq = termo();
    while (eh("+") || eh("-")) {
      const op = tk[p++].v;
      const a = esq, b = termo();
      esq = op === "+" ? (v) => a(v) + b(v) : (v) => a(v) - b(v);
    }
    return esq;
  }
  function comecaFator() {
    const t = ver();
    return !!t && (t.t === "num" || t.t === "id" || (t.t === "op" && t.v === "("));
  }
  function termo(): Funcao {
    let esq = unario();
    for (;;) {
      if (eh("*") || eh("/")) {
        const op = tk[p++].v;
        const a = esq, b = unario();
        esq = op === "*" ? (v) => a(v) * b(v) : (v) => a(v) / b(v);
      } else if (comecaFator()) {
        const a = esq, b = potencia();
        esq = (v) => a(v) * b(v);
      } else break;
    }
    return esq;
  }
  function unario(): Funcao {
    if (eh("-")) { p++; const a = unario(); return (v) => -a(v); }
    if (eh("+")) { p++; return unario(); }
    return potencia();
  }
  function potencia(): Funcao {
    const base = primario();
    if (eh("^")) {
      p++;
      const exp = unario();
      return (v) => Math.pow(base(v), exp(v));
    }
    return base;
  }
  function primario(): Funcao {
    const t = ver();
    if (!t) throw new Error(`Expressão incompleta: "${expr}"`);
    if (t.t === "num") { p++; const n = t.v; return () => n; }
    if (t.t === "op" && t.v === "(") { p++; const e = soma(); comer(")"); return e; }
    if (t.t === "id") {
      p++;
      const nome = t.v;
      if (nome in FUNCOES && eh("(")) {
        p++;
        const args: Funcao[] = [soma()];
        while (eh(",")) { p++; args.push(soma()); }
        comer(")");
        const f = FUNCOES[nome];
        return (v) => f(...args.map((a) => a(v)));
      }
      if (nome in FUNCOES) {
        // sen x  (sem parênteses): aplica ao próximo fator
        const a = potencia();
        const f = FUNCOES[nome];
        return (v) => f(a(v));
      }
      if (nome in CONSTANTES && !conj.has(nome)) { const c = CONSTANTES[nome]; return () => c; }
      return (v) => v[nome] ?? NaN;
    }
    throw new Error(`Símbolo inesperado "${t.v}" na expressão "${expr}"`);
  }

  const f = soma();
  if (p < tk.length) throw new Error(`Sobrou "${tk[p].v}" na expressão "${expr}"`);
  return f;
}

/** Versão que nunca lança erro: expressão inválida vira função NaN e o erro é devolvido. */
export function compilarSeguro(expr: string, conhecidas: string[] = ["x"]): { f: Funcao; erro: string | null } {
  try {
    return { f: compilar(expr, conhecidas), erro: null };
  } catch (e) {
    return { f: () => NaN, erro: e instanceof Error ? e.message : String(e) };
  }
}

/** Derivada numérica central. */
export function derivar(f: Funcao, v: Variaveis, nome = "x", h = 1e-4): number {
  const x = v[nome];
  return (f({ ...v, [nome]: x + h }) - f({ ...v, [nome]: x - h })) / (2 * h);
}

/** Integral numérica (Simpson) de a até b. */
export function integrar(f: Funcao, v: Variaveis, a: number, b: number, n = 400, nome = "x"): number {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f({ ...v, [nome]: a }) + f({ ...v, [nome]: b });
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f({ ...v, [nome]: a + i * h });
  return (s * h) / 3;
}

/** Formata número no padrão brasileiro com até `casas` casas decimais. */
export function fmt(n: number, casas = 2): string {
  if (!Number.isFinite(n)) return n > 0 ? "∞" : n < 0 ? "−∞" : "indefinido";
  const r = Number(n.toFixed(casas));
  return r.toLocaleString("pt-BR", { maximumFractionDigits: casas }).replace("-", "−");
}
