/**
 * Gera src/data/conteudo.gerado.ts: o índice das aulas que já têm texto em
 * content/<materia>/mNN/aNN.mdx. Roda sozinho antes de `npm run dev` e
 * `npm run build` (scripts predev/prebuild), então basta salvar o .mdx.
 */
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MATERIAS, aulaId } from "../src/data/curriculo";

const raiz = join(__dirname, "..");
const entradas: string[] = [];
const sobrando: string[] = [];

for (const m of MATERIAS) {
  const pasta = join(raiz, "content", m.slug);
  if (!existsSync(pasta)) continue;
  for (const dirMod of readdirSync(pasta)) {
    const mm = /^m(\d{2})$/.exec(dirMod);
    if (!mm) continue;
    for (const arq of readdirSync(join(pasta, dirMod))) {
      const ma = /^a(\d{2})\.mdx$/.exec(arq);
      if (!ma) continue;
      const mod = m.modulos.find((x) => x.numero === Number(mm[1]));
      const aula = mod?.aulas.find((x) => x.numero === Number(ma[1]));
      const caminho = `content/${m.slug}/${dirMod}/${arq}`;
      if (!aula) {
        sobrando.push(caminho);
        continue;
      }
      entradas.push(`  ${JSON.stringify(aulaId(m.slug, mod!.numero, aula.numero))}: () => import("../../${caminho}") as Promise<ModuloAula>,`);
    }
  }
}
entradas.sort();

const saida = `// GERADO por scripts/gerar-indice-conteudo.ts. Não edite à mão.
import type { ModuloAula } from "@/components/aula/tipos";

export const CONTEUDO: Record<string, () => Promise<ModuloAula>> = {
${entradas.join("\n")}
};
`;
writeFileSync(join(raiz, "src", "data", "conteudo.gerado.ts"), saida);
console.log(`Índice de conteúdo: ${entradas.length} aula(s) com texto.`);
if (sobrando.length) console.warn(`Arquivos sem aula correspondente (ignorados):\n  ${sobrando.join("\n  ")}`);
