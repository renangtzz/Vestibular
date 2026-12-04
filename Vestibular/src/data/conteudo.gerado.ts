// GERADO por scripts/gerar-indice-conteudo.ts. Não edite à mão.
import type { ModuloAula } from "@/components/aula/tipos";

export const CONTEUDO: Record<string, () => Promise<ModuloAula>> = {
  "matematica-m01-a01": () => import("../../content/matematica/m01/a01.mdx") as Promise<ModuloAula>,
  "matematica-m01-a02": () => import("../../content/matematica/m01/a02.mdx") as Promise<ModuloAula>,
  "matematica-m01-a03": () => import("../../content/matematica/m01/a03.mdx") as Promise<ModuloAula>,
  "matematica-m01-a04": () => import("../../content/matematica/m01/a04.mdx") as Promise<ModuloAula>,
  "matematica-m01-a05": () => import("../../content/matematica/m01/a05.mdx") as Promise<ModuloAula>,
  "matematica-m01-a06": () => import("../../content/matematica/m01/a06.mdx") as Promise<ModuloAula>,
  "matematica-m01-a07": () => import("../../content/matematica/m01/a07.mdx") as Promise<ModuloAula>,
  "matematica-m01-a08": () => import("../../content/matematica/m01/a08.mdx") as Promise<ModuloAula>,
  "matematica-m01-a09": () => import("../../content/matematica/m01/a09.mdx") as Promise<ModuloAula>,
  "matematica-m01-a10": () => import("../../content/matematica/m01/a10.mdx") as Promise<ModuloAula>,
};
