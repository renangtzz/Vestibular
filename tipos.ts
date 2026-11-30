import type { ComponentType } from "react";

/**
 * Metadados que toda aula de conteúdo exporta no topo do .mdx:
 *
 *   export const meta = {
 *     objetivos: ["...", "..."],
 *     duracaoMin: 25,
 *     assuntos: ["...", "..."],
 *   };
 */
export interface MetaAula {
  /** 2 a 4 frases curtas: "Ao final, você consegue ...". */
  objetivos: string[];
  /** Tempo estimado de leitura + prática, em minutos. */
  duracaoMin: number;
  /**
   * Assuntos da aula. São os mesmos usados no campo `topic` das questões
   * (tabela questions), para o filtro "escolher o assunto" dos exercícios.
   */
  assuntos: string[];
  /** Ids de aulas que convém ter feito antes, ex.: "matematica-m01-a04". */
  preRequisitos?: string[];
}

export interface ModuloAula {
  default: ComponentType;
  meta?: MetaAula;
}
