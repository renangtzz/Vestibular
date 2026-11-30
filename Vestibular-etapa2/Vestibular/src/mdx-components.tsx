import type { MDXComponents } from "mdx/types";
import { Destaque, Exemplo, Figura, Resumo } from "@/components/aula/blocos";
import { Cartoes, MiniQuiz } from "@/components/aula/interativos-base";

/**
 * Componentes disponíveis em todo .mdx de aula sem precisar de import.
 * Etapa 3: registrar aqui os interativos (Grafico, CirculoTrigonometrico...).
 */
const componentes: MDXComponents = {
  Destaque,
  Exemplo,
  Figura,
  Resumo,
  MiniQuiz,
  Cartoes,
};

export function useMDXComponents(): MDXComponents {
  return componentes;
}
