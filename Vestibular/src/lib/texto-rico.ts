import "server-only";
import katex from "katex";

/**
 * Transforma o texto curto das questões (enunciado, alternativas e
 * explicação) em HTML: **negrito**, *itálico*, `código`, $fórmula$,
 * $$fórmula em destaque$$ e parágrafos (linha em branco). Para um cifrão
 * literal (R\$ 10), escreva \$. Roda só no servidor.
 */
const DOLAR = "\u0000DOLAR\u0000";

function escapar(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function marcacao(s: string) {
  return escapar(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/\n{2,}/g, "</p><p>")
    .replace(/\n/g, "<br/>");
}

function formula(tex: string, destaque: boolean) {
  return katex.renderToString(tex.replaceAll(DOLAR, "\\$"), {
    displayMode: destaque,
    throwOnError: false,
    strict: "ignore",
    output: "htmlAndMathml",
  });
}

function converter(texto: string) {
  const partes = texto.replace(/\\\$/g, DOLAR).split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
  return partes
    .map((p) => {
      if (p.length > 4 && p.startsWith("$$") && p.endsWith("$$")) return formula(p.slice(2, -2), true);
      if (p.length > 2 && p.startsWith("$") && p.endsWith("$")) return formula(p.slice(1, -1), false);
      return marcacao(p);
    })
    .join("")
    .replaceAll(DOLAR, "$");
}

/** Bloco com parágrafos (enunciado, explicação). */
export function textoRico(texto: string): string {
  return `<p>${converter(texto.trim())}</p>`;
}

/** Uma linha só, sem parágrafo (alternativas). */
export function linhaRica(texto: string): string {
  return converter(texto.trim());
}
