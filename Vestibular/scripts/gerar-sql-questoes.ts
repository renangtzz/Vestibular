/**
 * Lê content/questoes/<materia>/mNN-aNN.json, valida e gera o SQL que
 * grava as questões no banco (upsert pelo código, pode rodar de novo).
 *
 *   npm run gerar-questoes              → supabase/migrations/0005_banco_questoes.sql (todas)
 *   npm run gerar-questoes -- fisica    → supabase/questoes/fisica.sql (uma matéria)
 *
 * Formato dos arquivos: content/questoes/README.md
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { MATERIAS, getAulaPorId } from "../src/data/curriculo";

type Dificuldade = "facil" | "medio" | "dificil";
interface QuestaoArquivo {
  dificuldade: Dificuldade;
  assunto: string;
  enunciado: string;
  alternativas: string[];
  correta: string | number;
  explicacao: string;
  imagem?: string;
  fonte?: string;
  ativa?: boolean;
}

const raiz = join(__dirname, "..");
const filtro = process.argv[2];
if (filtro && !MATERIAS.some((m) => m.slug === filtro)) {
  console.error(`Matéria desconhecida: ${filtro}. Use: ${MATERIAS.map((m) => m.slug).join(", ")}`);
  process.exit(1);
}
const saida = filtro
  ? join(raiz, "supabase", "questoes", `${filtro}.sql`)
  : join(raiz, "supabase", "migrations", "0005_banco_questoes.sql");

const LETRA: Record<Dificuldade, string> = { facil: "f", medio: "m", dificil: "d" };
const erros: string[] = [];
const avisos: string[] = [];
const linhas: string[] = [];
const porAula = new Map<string, Record<Dificuldade, number>>();

function sql(s: string | null | undefined) {
  return s == null ? "null" : `'${s.replace(/'/g, "''")}'`;
}

for (const m of MATERIAS) {
  if (filtro && m.slug !== filtro) continue;
  const pasta = join(raiz, "content", "questoes", m.slug);
  if (!existsSync(pasta)) continue;
  for (const arq of readdirSync(pasta).sort()) {
    if (!arq.endsWith(".json")) continue;
    const onde = `content/questoes/${m.slug}/${arq}`;
    let dados: { aula: string; questoes: QuestaoArquivo[] };
    try {
      dados = JSON.parse(readFileSync(join(pasta, arq), "utf8"));
    } catch (e) {
      erros.push(`${onde}: JSON inválido (${(e as Error).message})`);
      continue;
    }
    const esperado = `${m.slug}-${arq.replace(/\.json$/, "")}`;
    if (dados.aula !== esperado) erros.push(`${onde}: "aula" deveria ser "${esperado}"`);
    const aula = getAulaPorId(dados.aula);
    if (!aula) {
      erros.push(`${onde}: aula ${dados.aula} não existe no currículo`);
      continue;
    }
    if (aula.aula.tipo !== "conteudo") avisos.push(`${onde}: ${dados.aula} é uma atividade; questões devem ficar nas aulas de conteúdo`);

    const contagem: Record<Dificuldade, number> = { facil: 0, medio: 0, dificil: 0 };
    (dados.questoes ?? []).forEach((q, i) => {
      const ref = `${onde} questão ${i + 1}`;
      if (!(q.dificuldade in LETRA)) return erros.push(`${ref}: dificuldade "${q.dificuldade}" inválida`);
      if (!q.enunciado?.trim() || !q.explicacao?.trim() || !q.assunto?.trim()) return erros.push(`${ref}: falta enunciado, assunto ou explicação`);
      const alts = q.alternativas ?? [];
      if (alts.length < 2 || alts.length > 5) return erros.push(`${ref}: precisa de 2 a 5 alternativas`);
      if (alts.length !== 5) avisos.push(`${ref}: ${alts.length} alternativas (a UFRGS usa 5)`);
      if (new Set(alts.map((a) => a.trim().toLowerCase())).size !== alts.length) erros.push(`${ref}: alternativas repetidas`);
      const correta = typeof q.correta === "number" ? q.correta : "ABCDE".indexOf(String(q.correta).trim().toUpperCase());
      if (!(correta >= 0 && correta < alts.length)) return erros.push(`${ref}: "correta" inválida (${q.correta})`);

      contagem[q.dificuldade] += 1;
      const codigo = `${dados.aula}-${LETRA[q.dificuldade]}${String(contagem[q.dificuldade]).padStart(2, "0")}`;
      linhas.push(
        `(${[
          sql(codigo), sql(dados.aula), sql(q.assunto.trim()), `'${q.dificuldade}'`,
          sql(q.enunciado), `${sql(JSON.stringify(alts))}::jsonb`, String(correta),
          sql(q.explicacao), sql(q.imagem), sql(q.fonte ?? "manual"), q.ativa === false ? "false" : "true",
        ].join(", ")})`,
      );
    });
    porAula.set(dados.aula, contagem);
  }
}

if (erros.length) {
  console.error(`Erros (nada foi gerado):\n  ${erros.join("\n  ")}`);
  process.exit(1);
}
if (avisos.length) console.warn(`Avisos:\n  ${avisos.join("\n  ")}`);

const cabecalho = `-- GERADO por scripts/gerar-sql-questoes.ts a partir de content/questoes/. Não edite à mão.
-- ${linhas.length} questões em ${porAula.size} aulas${filtro ? ` (${filtro})` : ""}. Rode depois do 0004. Pode rodar de novo.
`;
const blocos: string[] = [];
for (let i = 0; i < linhas.length; i += 200) {
  blocos.push(`insert into public.questions
  (codigo, lesson_id, topic, difficulty, statement, options, correct_index, explanation, image_url, source, active)
values
${linhas.slice(i, i + 200).join(",\n")}
on conflict (codigo) do update set
  lesson_id = excluded.lesson_id, topic = excluded.topic, difficulty = excluded.difficulty,
  statement = excluded.statement, options = excluded.options, correct_index = excluded.correct_index,
  explanation = excluded.explanation, image_url = excluded.image_url, source = excluded.source,
  active = excluded.active;
`);
}

mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, `${cabecalho}\n${blocos.join("\n")}`);
const incompletas = [...porAula.values()].filter((c) => c.facil < 10 || c.medio < 10 || c.dificil < 10).length;
console.log(`${linhas.length} questões em ${porAula.size} aulas → ${saida.replace(raiz + "/", "")}`);
if (incompletas) console.log(`${incompletas} aula(s) abaixo da meta de 10 questões por dificuldade.`);
