import type { MDXComponents } from "mdx/types";
import "katex/dist/katex.min.css";
import { Destaque, Exemplo, Figura, Resumo } from "@/components/aula/blocos";
import { MiniQuiz } from "@/components/aula/interativos-base";
import * as Interativos from "@/components/interativos";

/**
 * Componentes disponíveis em todo .mdx de aula sem precisar de import:
 * blocos de texto (etapa 2) + biblioteca de interativos (etapa 3).
 * Lista e exemplos: content/INTERATIVOS.md e a página /interativos.
 */
const componentes: MDXComponents = {
  Destaque,
  Exemplo,
  Figura,
  Resumo,
  MiniQuiz,
  ...Interativos,
};

export function useMDXComponents(): MDXComponents {
  return componentes;
}
