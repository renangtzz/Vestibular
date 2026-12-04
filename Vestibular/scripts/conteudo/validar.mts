/**
 * Checagens automáticas do conteúdo gerado (etapa 7), antes de salvar:
 * - Aula (MDX): compila com as mesmas extensões do site (GFM, fórmulas KaTeX
 *   com erro fatal), renderiza com os componentes reais (pega componente
 *   inexistente e props quebradas), confere meta, seções obrigatórias e as
 *   funções dos gráficos.
 * - Questões: formato do banco, 5 alternativas distintas, fórmulas válidas,
 *   assunto dentro de meta.assuntos.
 */
import { evaluate } from "@mdx-js/mdx";
import katex from "katex";
import { createElement, type ComponentType } from "react";
import * as runtime from "react/jsx-runtime";
import { renderToString } from "react-dom/server";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { Destaque, Exemplo, Figura, Resumo } from "../../src/components/aula/blocos";
import { MiniQuiz } from "../../src/components/aula/interativos-base";
import * as Interativos from "../../src/components/interativos";
import { compilarSeguro } from "../../src/components/interativos/expressao";

export interface Meta {
  objetivos: string[];
  duracaoMin: number;
  assuntos: string[];
  preRequisitos?: string[];
}

const BLOCOS = { Destaque, Exemplo, Figura, Resumo, MiniQuiz };
const INTERATIVOS_DIDATICOS = Object.keys(Interativos).filter((n) => !["Cartoes"].includes(n));

/** Envolve cada componente para registrar as props usadas. */
function componentesEspioes(usos: { nome: string; props: Record<string, unknown> }[]) {
  const todos: Record<string, ComponentType<Record<string, unknown>>> = { ...BLOCOS, ...Interativos } as never;
  const saida: Record<string, ComponentType<Record<string, unknown>>> = {};
  for (const [nome, C] of Object.entries(todos)) {
    saida[nome] = (props: Record<string, unknown>) => {
      usos.push({ nome, props });
      return createElement(C, props);
    };
  }
  return saida;
}

function checarGrafico(props: Record<string, unknown>, erros: string[]) {
  const params = ((props.parametros as { nome: string }[] | undefined) ?? []).map((p) => p.nome);
  const conhecidas = ["x", ...params];
  const funcoes = (props.funcoes as (string | { expr: string })[] | undefined) ?? [];
  for (const f of funcoes) {
    const expr = typeof f === "string" ? f : f?.expr;
    if (typeof expr !== "string") {
      erros.push(`Grafico: função sem expr (${JSON.stringify(f)})`);
      continue;
    }
    const { erro } = compilarSeguro(expr, conhecidas);
    if (erro) erros.push(`Grafico: expressão "${expr}" inválida: ${erro}`);
  }
  for (const p of (props.pontos as { x: unknown; y: unknown }[] | undefined) ?? []) {
    for (const v of [p.x, p.y]) {
      if (typeof v === "string" && compilarSeguro(v, params).erro) erros.push(`Grafico: ponto "${v}" inválido`);
    }
  }
}

function checarFuncaoUnica(nome: string, props: Record<string, unknown>, erros: string[]) {
  const f = props.funcao;
  if (typeof f !== "string") return erros.push(`${nome}: prop "funcao" precisa ser texto`);
  const { erro } = compilarSeguro(f, ["x"]);
  if (erro) erros.push(`${nome}: função "${f}" inválida: ${erro}`);
}

export async function validarAula(mdx: string): Promise<{ erros: string[]; meta?: Meta; html?: string }> {
  const erros: string[] = [];
  let mod: { default: ComponentType<{ components?: object }>; meta?: Meta };
  try {
    mod = (await evaluate(mdx, {
      ...runtime,
      remarkPlugins: [remarkGfm, remarkMath],
      rehypePlugins: [[rehypeKatex, { strict: false, throwOnError: true }]],
    } as never)) as never;
  } catch (e) {
    return { erros: [`MDX não compila: ${(e as Error).message.split("\n")[0]}`] };
  }

  const meta = mod.meta;
  if (!meta) erros.push("Falta `export const meta = {...}`");
  else {
    if (!Array.isArray(meta.objetivos) || meta.objetivos.length < 2) erros.push("meta.objetivos: pelo menos 2");
    if (typeof meta.duracaoMin !== "number" || meta.duracaoMin < 10 || meta.duracaoMin > 60) erros.push("meta.duracaoMin: número entre 10 e 60");
    if (!Array.isArray(meta.assuntos) || meta.assuntos.length < 2 || meta.assuntos.length > 6) erros.push("meta.assuntos: de 2 a 6 assuntos");
    else if (meta.assuntos.some((a) => typeof a !== "string" || a !== a.toLowerCase() || a.length > 60)) erros.push("meta.assuntos: textos curtos em minúsculas");
  }

  const usos: { nome: string; props: Record<string, unknown> }[] = [];
  let html = "";
  try {
    html = renderToString(createElement(mod.default, { components: componentesEspioes(usos) }));
  } catch (e) {
    erros.push(`Erro ao renderizar: ${(e as Error).message.split("\n")[0]}`);
  }

  for (const u of usos) {
    if (u.nome === "Destaque" && u.props.tipo !== undefined && !["conceito", "atencao", "engenharia"].includes(u.props.tipo as string)) {
      erros.push(`Destaque: tipo "${u.props.tipo}" não existe (use conceito, atencao ou engenharia)`);
    }
    if (u.nome === "Grafico") checarGrafico(u.props, erros);
    if (u.nome === "RetaTangente" || u.nome === "AreaSobCurva") checarFuncaoUnica(u.nome, u.props, erros);
    if (u.nome === "MiniQuiz") {
      const alts = u.props.alternativas as unknown[];
      const c = u.props.correta as number;
      if (!Array.isArray(alts) || alts.length < 3) erros.push("MiniQuiz: pelo menos 3 alternativas");
      else if (!(Number.isInteger(c) && c >= 0 && c < alts.length)) erros.push(`MiniQuiz: "correta" fora das alternativas (${c})`);
      for (const t of [u.props.pergunta, ...(alts ?? []), u.props.explicacao]) {
        if (typeof t === "string" && t.includes("$")) erros.push("MiniQuiz: não use $ (as props são texto puro; use ², ×, ÷, √)");
      }
    }
    if (["MiniQuiz", "Cartoes", "Exemplo"].includes(u.nome) && semAcento(JSON.stringify(u.props.children ? { ...u.props, children: "" } : u.props))) {
      erros.push(`${u.nome}: texto sem acentos nas props (escreva com acentuação normal: número, não, até...)`);
    }
    if (u.nome === "Cartoes") {
      const itens = u.props.itens as { frente?: string; verso?: string }[];
      if (!Array.isArray(itens) || itens.length < 4) erros.push("Cartoes: pelo menos 4 itens");
      else if (itens.some((i) => !i.frente || !i.verso)) erros.push("Cartoes: todo item precisa de frente e verso");
    }
    if (u.nome === "Figura" && typeof u.props.src === "string" && !u.props.src.startsWith("/")) {
      erros.push(`Figura: use só imagens próprias em /aulas/... (recebi ${u.props.src})`);
    }
  }

  const nomes = new Set(usos.map((u) => u.nome));
  if (!/^## Para que serve/m.test(mdx)) erros.push('Falta a seção "## Para que serve"');
  if (!nomes.has("Destaque") || !usos.some((u) => u.nome === "Destaque" && u.props.tipo === "engenharia")) erros.push('Falta <Destaque tipo="engenharia">');
  if (usos.filter((u) => u.nome === "Exemplo").length < 2) erros.push("Pelo menos 2 <Exemplo>");
  if (!nomes.has("MiniQuiz")) erros.push("Falta <MiniQuiz>");
  if (!nomes.has("Resumo")) erros.push("Falta <Resumo>");
  if (!nomes.has("Cartoes")) erros.push("Falta <Cartoes>");
  if (!INTERATIVOS_DIDATICOS.some((n) => nomes.has(n))) erros.push("Falta pelo menos um componente interativo");

  return { erros, meta, html };
}

// ---------- Questões ----------

export type Dificuldade = "facil" | "medio" | "dificil";
export interface Questao {
  dificuldade: Dificuldade;
  assunto: string;
  enunciado: string;
  alternativas: string[];
  correta: string;
  explicacao: string;
  fonte?: string;
}

/** Palavras comuns que, sem acento, mostram texto "desacentuado" pelo modelo. */
const SEM_ACENTO = /\b(nao|numeros?|ate|voce|tambem|sao|entao|unico|posicao|formula|calculo|solucao|tres|equacao|funcao|divisao|multiplicacao|adicao|subtracao)\b/i;
export function semAcento(t: string): boolean {
  return SEM_ACENTO.test(t.replace(/\$[^$]*\$/g, ""));
}

/**
 * Em JSON, "\times" com uma barra só vira TAB + "imes". Conserta os casos
 * comuns de LaTeX com a barra engolida (\t, \f, \b, \r, \n + letras).
 */
export function consertarEscapes(t: string): string {
  return t
    .replace(/\t(?=[a-z])/g, "\\t")
    .replace(/\f(?=[a-z])/g, "\\f")
    .replace(/\x08(?=[a-z])/g, "\\b")
    .replace(/\r(?=[a-z])/g, "\\r")
    .replace(/\v(?=[a-z])/g, "\\v")
    .replace(/\n(?=(eq|abla|otin|ot|u|i|eg|exists|leq|geq|parallel)\b)/g, "\\n");
}

function checarFormulas(texto: string): string | null {
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texto))) {
    try {
      katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: false, displayMode: Boolean(m[1]) });
    } catch (e) {
      return (e as Error).message;
    }
  }
  const semFormulas = texto.replace(re, "");
  if (semFormulas.includes("$")) return "cifrão solto (fórmula sem fechar)";
  if (/[{}\\]/.test(semFormulas)) return "LaTeX fora de $...$ (ex.: 2{,}5 sem cifrões)";
  return null;
}

export function validarQuestao(q: Questao, assuntos: string[]): string[] {
  const erros: string[] = [];
  if (!["facil", "medio", "dificil"].includes(q.dificuldade)) erros.push(`dificuldade "${q.dificuldade}"`);
  if (!assuntos.includes(q.assunto)) erros.push(`assunto "${q.assunto}" fora de meta.assuntos`);
  if (!q.enunciado?.trim() || !q.explicacao?.trim()) erros.push("enunciado/explicação vazios");
  if (!Array.isArray(q.alternativas) || q.alternativas.length !== 5) erros.push("precisa de 5 alternativas");
  else if (new Set(q.alternativas.map((a) => a.trim().toLowerCase())).size !== 5) erros.push("alternativas repetidas");
  if (!"ABCDE".includes(q.correta) || q.correta.length !== 1) erros.push(`correta "${q.correta}"`);
  if (/\b(alternativa|letra|op[cç][aã]o)\s*\(?[A-E]\)?(?![a-zà-ú])/i.test(q.explicacao)) erros.push("explicação cita letra de alternativa");
  if ([q.enunciado, q.explicacao, ...(q.alternativas ?? [])].some((t) => /[\u0000-\u0008\u000b-\u001f]/.test(t ?? ""))) erros.push("caractere de controle (barra do LaTeX perdida)");
  if (semAcento(`${q.enunciado} ${q.explicacao}`)) erros.push("texto sem acentos");
  for (const t of [q.enunciado, q.explicacao, ...(q.alternativas ?? [])]) {
    const e = checarFormulas(t ?? "");
    if (e) {
      erros.push(`fórmula inválida: ${e.slice(0, 80)}`);
      break;
    }
  }
  return erros;
}
