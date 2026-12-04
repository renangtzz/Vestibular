/**
 * Produção de conteúdo com o Gemini (etapa 7): escreve as aulas (MDX) e o
 * banco de questões (30 por aula: 10 fáceis, 10 médias, 10 difíceis).
 *
 *   npm run gerar-conteudo -- matematica 1        → Matemática, módulo 1 inteiro
 *   npm run gerar-conteudo -- matematica 1 3      → só a aula 3
 *   npm run gerar-conteudo -- matematica          → a matéria toda, na ordem
 *   npm run gerar-conteudo -- todas               → tudo: módulo 1 de todas as matérias, depois o 2...
 *
 * Opções: --so-aulas, --so-questoes, --refazer (reescreve aulas já prontas),
 *         --max-aulas N (para depois de N aulas novas).
 *
 * Pode rodar quantas vezes quiser: pula o que já está pronto e completa o que
 * falta. Quando a cota grátis do dia acaba, para e salva o que fez; rode de
 * novo no dia seguinte. Cada aula passa pelas checagens de
 * scripts/conteudo/validar.mts; cada questão é resolvida de novo por outro
 * modelo e só entra se o gabarito bater.
 *
 * Depois: `npm run gerar-questoes -- <materia>` gera o SQL das questões para o
 * Supabase, e o índice das aulas se atualiza sozinho no build.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { MATERIAS, aulasDaMateria, type AulaCompleta } from "../../src/data/curriculo";
import { CotaEsgotada, MODELOS, gemini, lerJson, semCercas, uso } from "./gemini.mjs";
import { ESQUEMA_QUESTOES, SISTEMA, lerRespostas, promptAula, promptQuestoes, promptVerificacao } from "./prompts.mjs";
import { consertarEscapes, validarAula, validarQuestao, type Dificuldade, type Questao } from "./validar.mjs";

const raiz = join(import.meta.dirname, "..", "..");
const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const valor = (n: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? Number(args[i + 1]) : undefined;
};
const posicionais = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--max"));
const [alvo, modArg, aulaArg] = posicionais;
const META = 10;
const DIFS: Dificuldade[] = ["facil", "medio", "dificil"];

if (!alvo) {
  console.log("Uso: npm run gerar-conteudo -- <materia|todas> [modulo] [aula] [--so-aulas] [--so-questoes] [--refazer] [--max-aulas N]");
  process.exit(1);
}
const materias = alvo === "todas" ? MATERIAS : MATERIAS.filter((m) => m.slug === alvo);
if (!materias.length) {
  console.error(`Matéria desconhecida: ${alvo}. Use: todas, ${MATERIAS.map((m) => m.slug).join(", ")}`);
  process.exit(1);
}
const selecionadas: AulaCompleta[] = materias
  .flatMap(aulasDaMateria)
  .filter((a) => a.aula.tipo === "conteudo")
  .filter((a) => !modArg || a.modulo.numero === Number(modArg))
  .filter((a) => !aulaArg || a.aula.numero === Number(aulaArg))
  // "todas": intercala as matérias, módulo 1 de todas antes do módulo 2 (como o cronograma).
  .sort((x, y) => (alvo === "todas" ? x.modulo.numero - y.modulo.numero : 0));

const pad = (n: number) => String(n).padStart(2, "0");
const caminhoAula = (a: AulaCompleta) => join(raiz, "content", a.materia.slug, `m${pad(a.modulo.numero)}`, `a${pad(a.aula.numero)}.mdx`);
const caminhoQuestoes = (a: AulaCompleta) => join(raiz, "content", "questoes", a.materia.slug, `m${pad(a.modulo.numero)}-a${pad(a.aula.numero)}.json`);
const pastaRejeitados = join(raiz, ".geracao");

function salvar(arq: string, texto: string) {
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, texto);
}

// ---------- Aula ----------

async function produzirAula(a: AulaCompleta, assuntosObrigatorios: string[]): Promise<boolean> {
  let anterior: { mdx: string; erros: string[] } | undefined;
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    let texto: string, modelo: string;
    try {
      ({ texto, modelo } = await gemini(MODELOS.aula, promptAula(a, assuntosObrigatorios, anterior), { sistema: SISTEMA, temperatura: 0.6 }));
    } catch (e) {
      if (e instanceof CotaEsgotada) throw e;
      console.log(`    ✗ tentativa ${tentativa}: ${(e as Error).message.slice(0, 120)}`);
      continue;
    }
    const mdx = semCercas(texto);
    const { erros, meta } = await validarAula(mdx);
    const faltando = assuntosObrigatorios.filter((s) => !meta?.assuntos?.includes(s));
    if (faltando.length) erros.push(`meta.assuntos precisa incluir ${JSON.stringify(faltando)}`);
    if (!erros.length) {
      salvar(caminhoAula(a), mdx);
      console.log(`    ✓ aula escrita (${modelo}, tentativa ${tentativa}, ${mdx.split(/\s+/).length} palavras)`);
      return true;
    }
    console.log(`    ✗ tentativa ${tentativa} (${modelo}): ${erros.slice(0, 4).join(" | ")}`);
    anterior = { mdx, erros };
  }
  if (!anterior) return false;
  salvar(join(pastaRejeitados, `${a.id}.mdx`), `{/* REJEITADA:\n- ${anterior!.erros.join("\n- ").replace(/\*\//g, "* /")}\n*/}\n\n${anterior!.mdx}`);
  console.log(`    ! aula não passou nas checagens; rascunho em .geracao/${a.id}.mdx`);
  return false;
}

// ---------- Questões ----------

interface ArquivoQuestoes {
  aula: string;
  questoes: (Questao & { ativa?: boolean })[];
}

function lerQuestoes(a: AulaCompleta): ArquivoQuestoes {
  const arq = caminhoQuestoes(a);
  return existsSync(arq) ? JSON.parse(readFileSync(arq, "utf8")) : { aula: a.id, questoes: [] };
}

/** Embaralha as alternativas e equilibra a posição do gabarito (A–E). */
function embaralhar(q: Questao, usoPosicao: number[]): Questao {
  const certa = q.alternativas["ABCDE".indexOf(q.correta)];
  const erradas = q.alternativas.filter((t) => t !== certa).sort(() => Math.random() - 0.5);
  const menor = Math.min(...usoPosicao);
  const candidatas = usoPosicao.map((n, i) => (n === menor ? i : -1)).filter((i) => i >= 0);
  const pos = candidatas[Math.floor(Math.random() * candidatas.length)];
  usoPosicao[pos]++;
  erradas.splice(pos, 0, certa);
  return { ...q, alternativas: erradas, correta: "ABCDE"[pos] };
}

async function revisar(a: AulaCompleta, questoes: Questao[]): Promise<Questao[]> {
  const LOTE = 10;
  const aprovadas: Questao[] = [];
  for (let i = 0; i < questoes.length; i += LOTE) {
    const lote = questoes.slice(i, i + LOTE);
    const prompt = promptVerificacao(a, lote);
    const r1 = await gemini(MODELOS.verificacao, prompt, { codigo: true, temperatura: 0 });
    const r2 = await gemini(MODELOS.verificacao.filter((m) => m !== r1.modelo), prompt, { codigo: true, temperatura: 0 });
    const v1 = lerRespostas(r1.texto);
    const v2 = lerRespostas(r2.texto);
    lote.forEach((q, j) => {
      const ok = v1.get(j + 1) === q.correta && v2.get(j + 1) === q.correta;
      if (ok) aprovadas.push(q);
      else if (process.env.DEBUG_REVISAO) console.log(`      recusada [${q.correta} vs ${v1.get(j + 1)}/${v2.get(j + 1)}]: ${q.enunciado.slice(0, 90)}`);
    });
  }
  return aprovadas;
}

async function produzirQuestoes(a: AulaCompleta) {
  const mdx = readFileSync(caminhoAula(a), "utf8");
  const { meta } = await validarAula(mdx);
  const arquivo = lerQuestoes(a);
  const assuntos = [...new Set([...(meta?.assuntos ?? []), ...arquivo.questoes.map((q) => q.assunto)])];
  const usoPosicao = [0, 0, 0, 0, 0];
  for (const q of arquivo.questoes) {
    const i = typeof q.correta === "number" ? q.correta : "ABCDE".indexOf(q.correta);
    if (i >= 0) usoPosicao[i]++;
  }
  const contar = () =>
    Object.fromEntries(DIFS.map((d) => [d, Math.max(0, META - arquivo.questoes.filter((q) => q.dificuldade === d && q.ativa !== false).length)])) as Record<Dificuldade, number>;

  for (let rodada = 1; rodada <= 3; rodada++) {
    const faltam = contar();
    const total = DIFS.reduce((s, d) => s + faltam[d], 0);
    if (!total) break;
    // Pede algumas a mais: parte cai na checagem do gabarito.
    const pedir = Object.fromEntries(DIFS.map((d) => [d, faltam[d] ? faltam[d] + 2 : 0])) as Record<Dificuldade, number>;
    const ger = await gemini(MODELOS.questoes, promptQuestoes(a, mdx, assuntos, pedir, arquivo.questoes.map((q) => q.enunciado)), {
      sistema: SISTEMA,
      esquema: ESQUEMA_QUESTOES,
      temperatura: 0.8,
    });
    let novas: Questao[];
    try {
      novas = lerJson<Questao[]>(ger.texto);
    } catch {
      console.log(`    ✗ questões: JSON inválido (${ger.modelo})`);
      continue;
    }
    novas = novas.map((q) => ({
      ...q,
      enunciado: consertarEscapes(q.enunciado ?? ""),
      explicacao: consertarEscapes(q.explicacao ?? ""),
      // Alternativa só com LaTeX e sem cifrões ("4{,}6", "2 \\cdot 3"): vira fórmula.
      alternativas: (q.alternativas ?? []).map(consertarEscapes).map((t) => (!t.includes("$") && /[{}\\]/.test(t) ? `$${t}$` : t)),
    }));
    const validas = novas.filter((q) => {
      const e = validarQuestao(q, assuntos);
      if (e.length) console.log(`      descartada (formato): ${e[0]}`);
      return !e.length;
    });
    if (!validas.length) continue;

    // Dois revisores independentes (modelos diferentes, com Python para as contas).
    // A questão só entra se os dois chegarem ao mesmo gabarito.
    const aprovadas = await revisar(a, validas);
    let aceitas = 0;
    for (const q of aprovadas) {
      if (contar()[q.dificuldade] <= 0) continue;
      arquivo.questoes.push({ ...embaralhar(q, usoPosicao), fonte: "gemini" });
      aceitas++;
    }
    const recusadas = validas.length - aprovadas.length;
    console.log(`    ✓ questões rodada ${rodada}: ${aceitas} aceitas, ${recusadas} recusadas pelo revisor (${ger.modelo})`);
    salvar(caminhoQuestoes(a), JSON.stringify(arquivo, null, 2) + "\n");
  }
  const faltam = contar();
  const resto = DIFS.reduce((s, d) => s + faltam[d], 0);
  if (resto) console.log(`    ! faltam ${resto} questões (${DIFS.map((d) => `${d} ${faltam[d]}`).join(", ")}): rode de novo depois`);
}

// ---------- Execução ----------

const maxAulas = valor("--max-aulas") ?? Infinity;
let novas = 0;
let parouPorCota = false;
console.log(`${selecionadas.length} aulas de conteúdo selecionadas. Modelos: aula ${MODELOS.aula[0]}…, questões ${MODELOS.questoes[0]}…, revisão ${MODELOS.verificacao[0]}…`);
try {
  for (const a of selecionadas) {
    const temAula = existsSync(caminhoAula(a));
    const precisaAula = !flag("--so-questoes") && (!temAula || flag("--refazer"));
    const questoes = lerQuestoes(a).questoes;
    const completas = DIFS.every((d) => questoes.filter((q) => q.dificuldade === d && q.ativa !== false).length >= META);
    const precisaQuestoes = !flag("--so-aulas") && !completas;
    if (!precisaAula && !precisaQuestoes) continue;
    if (precisaAula && novas >= maxAulas) break;

    console.log(`\n${a.id}: ${a.aula.titulo}`);
    if (precisaAula) {
      const assuntosExistentes = [...new Set(questoes.map((q) => q.assunto))];
      const ok = await produzirAula(a, assuntosExistentes);
      novas++;
      if (!ok) continue;
    }
    if (precisaQuestoes && existsSync(caminhoAula(a))) {
      try {
        await produzirQuestoes(a);
      } catch (e) {
        if (e instanceof CotaEsgotada) throw e;
        console.log(`    ✗ questões: ${(e as Error).message.slice(0, 160)}`);
      }
    }
  }
} catch (e) {
  if (!(e instanceof CotaEsgotada)) throw e;
  parouPorCota = true;
  console.log(`\nParou: ${e.message}. O que já foi feito está salvo; rode de novo amanhã.`);
}

execSync("npx tsx scripts/gerar-indice-conteudo.ts", { cwd: raiz, stdio: "inherit" });
console.log(`\nPedidos ao Gemini nesta execução: ${JSON.stringify(uso)}`);
console.log(parouPorCota ? "Incompleto (cota)." : "Concluído.");
console.log("Próximo passo: npm run gerar-questoes -- <materia> e rodar o SQL no Supabase.");
