/**
 * Envia o banco de questões (content/questoes/) direto para o Supabase, sem
 * passar pelo SQL Editor. Usado pela produção automática diária (GitHub
 * Actions); também roda à mão.
 *
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run enviar-questoes
 *
 * SUPABASE_SECRET_KEY é a chave secreta (service role) do projeto: Supabase >
 * Project Settings > API Keys > Secret keys. Só em segredo do GitHub ou em
 * .env.local, nunca no código. Faz upsert pelo código da questão (o mesmo de
 * `npm run gerar-questoes`), então pode rodar quantas vezes quiser.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MATERIAS, getAulaPorId } from "../../src/data/curriculo";
import "./gemini.mjs"; // carrega .env.local

const raiz = join(import.meta.dirname, "..", "..");
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) {
  console.log("SUPABASE_URL/SUPABASE_SECRET_KEY não configuradas: questões não enviadas (use npm run gerar-questoes + SQL Editor).");
  process.exit(0);
}

const LETRA = { facil: "f", medio: "m", dificil: "d" } as const;
type Dif = keyof typeof LETRA;
const linhas: Record<string, unknown>[] = [];

for (const m of MATERIAS) {
  const pasta = join(raiz, "content", "questoes", m.slug);
  if (!existsSync(pasta)) continue;
  for (const arq of readdirSync(pasta).sort()) {
    if (!arq.endsWith(".json")) continue;
    const dados = JSON.parse(readFileSync(join(pasta, arq), "utf8")) as {
      aula: string;
      questoes: { dificuldade: Dif; assunto: string; enunciado: string; alternativas: string[]; correta: string | number; explicacao: string; imagem?: string; fonte?: string; ativa?: boolean }[];
    };
    if (!getAulaPorId(dados.aula)) throw new Error(`${arq}: aula ${dados.aula} não existe`);
    const cont: Record<Dif, number> = { facil: 0, medio: 0, dificil: 0 };
    for (const q of dados.questoes) {
      cont[q.dificuldade] += 1;
      const correta = typeof q.correta === "number" ? q.correta : "ABCDE".indexOf(q.correta.toUpperCase());
      linhas.push({
        codigo: `${dados.aula}-${LETRA[q.dificuldade]}${String(cont[q.dificuldade]).padStart(2, "0")}`,
        lesson_id: dados.aula,
        topic: q.assunto.trim(),
        difficulty: q.dificuldade,
        statement: q.enunciado,
        options: q.alternativas,
        correct_index: correta,
        explanation: q.explicacao,
        image_url: q.imagem ?? null,
        source: q.fonte ?? "manual",
        active: q.ativa !== false,
      });
    }
  }
}

for (let i = 0; i < linhas.length; i += 500) {
  const resp = await fetch(`${url}/rest/v1/questions?on_conflict=codigo`, {
    method: "POST",
    headers: {
      apikey: chave,
      Authorization: `Bearer ${chave}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(linhas.slice(i, i + 500)),
  });
  if (!resp.ok) throw new Error(`Supabase respondeu ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
}
console.log(`${linhas.length} questões enviadas ao Supabase.`);
