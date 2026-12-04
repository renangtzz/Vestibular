/**
 * Textos enviados ao Gemini para escrever aulas e questões (etapa 7).
 * Mudou o padrão das aulas? Ajuste aqui e em content/README.md.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AulaCompleta } from "../../src/data/curriculo";

const raiz = join(import.meta.dirname, "..", "..");
const ler = (p: string) => readFileSync(join(raiz, p), "utf8");

const NIVEL = {
  1: "Nível 1 (Fundamentos): parte do zero. Suponha que o aluno esqueceu tudo; explique cada passo e cada termo.",
  2: "Nível 2 (Ensino médio): conteúdo de ensino médio, com a profundidade cobrada no vestibular da UFRGS.",
  3: "Nível 3 (Domínio): ponte para a universidade. Rigor maior, notação de cálculo/física universitária quando fizer sentido.",
} as const;

export const SISTEMA = `Você é um professor brasileiro excelente, escrevendo um curso online para o Renan, que vai cursar Engenharia Civil na UFRGS e quer chegar às aulas da faculdade com a base completa em Matemática, Física, Química, Português, História e Geografia.
Escreva em português do Brasil, com "você", frases curtas, tom acolhedor e preciso. Nunca invente dados, datas ou fórmulas: na dúvida, deixe de fora. Use o formato brasileiro de números (vírgula decimal, ponto de milhar).`;

function contexto(a: AulaCompleta) {
  const { materia, modulo, aula } = a;
  const lista = modulo.aulas
    .map((x) => `${x.numero === aula.numero ? "→" : " "} Aula ${x.numero}: ${x.titulo}${x.tipo !== "conteudo" ? " (atividade automática)" : ""}`)
    .join("\n");
  const anteriores = materia.modulos
    .filter((m) => m.numero < modulo.numero)
    .map((m) => `M${m.numero}. ${m.titulo}`)
    .join("; ");
  return `Matéria: ${materia.nome}
Módulo ${modulo.numero}: ${modulo.titulo}
${NIVEL[modulo.nivel]}
Módulos anteriores (o aluno já viu): ${anteriores || "nenhum, é o primeiro"}
Aulas deste módulo:
${lista}

Esta aula: "${aula.titulo}" (id ${a.id}). Foque só no tema desta aula; o que é de outra aula do módulo, só mencione e deixe para ela.`;
}

export function promptAula(a: AulaCompleta, assuntosObrigatorios: string[], erros?: { mdx: string; erros: string[] }) {
  const base = `${contexto(a)}

Escreva o texto completo desta aula em MDX, seguindo exatamente o formato padrão abaixo.

## Formato padrão (content/README.md)
${ler("content/README.md")}

## Exemplo de aula no formato (content/_modelo.mdx)
${ler("content/_modelo.mdx")}

## Componentes interativos disponíveis (content/INTERATIVOS.md)
${ler("content/INTERATIVOS.md")}

## Regras obrigatórias
1. Responda SÓ com o MDX, sem cercas de código e sem comentários antes ou depois. Não copie o comentário {/* MODELO ... */} do exemplo.
2. Comece com \`export const meta = { objetivos, duracaoMin, assuntos, preRequisitos }\`:
   - objetivos: 3 a 4 frases começando com verbo no infinitivo.
   - duracaoMin: 20 a 40.
   - assuntos: 3 a 5 assuntos curtos, em minúsculas, que dividem o tema da aula (as questões vão ser classificadas por eles).${
     assuntosObrigatorios.length ? `\n   - assuntos DEVE incluir exatamente estes (já existem questões com eles): ${JSON.stringify(assuntosObrigatorios)}.` : ""
   }
   - preRequisitos: ids de aulas anteriores (formato "${a.materia.slug}-mNN-aNN"), só se forem mesmo necessárias; pode ser [].
3. Seções na ordem: "## Para que serve" (com um <Destaque tipo="engenharia"> mostrando o uso real na Engenharia Civil, sem exagero), depois 3 a 6 seções "##" explicando o conteúdo em partes curtas, com pelo menos 2 <Exemplo> resolvidos passo a passo, 1 ou 2 <MiniQuiz> no meio, pelo menos 1 componente interativo que ajude de verdade a entender (escolha da lista; ajuste as props ao tema), <Resumo> e <Cartoes> (5 a 8 cartões) no fim.
4. Tamanho: 900 a 1.800 palavras de texto. Profundidade adequada ao nível.
5. MDX é rígido. Fora de fórmulas, NUNCA escreva os caracteres { } < > soltos no texto: use "menor que"/"maior que" ou ponha dentro de $...$. Comentários só como {/* */}. Não use import nem outro export.
6. Fórmulas em KaTeX: $...$ no texto e $$...$$ em bloco (com $$ em linhas próprias). Decimal brasileiro em fórmula: 2{,}5. Multiplicação: \\cdot ou \\times.
7. As props de MiniQuiz (pergunta, alternativas, explicacao), de Cartoes (frente, verso) e o titulo de <Exemplo> são texto puro: NÃO use $ nelas; escreva com símbolos Unicode (², ³, ×, ÷, √, π, ≤, ≥, ≠) e SEMPRE com acentuação normal (número, não, até, é). Dentro do corpo (children) de Exemplo, Destaque e Resumo, use Markdown e fórmulas normalmente.
8. <Destaque> aceita só tipo="conceito", tipo="atencao" ou tipo="engenharia" (sem acento em "atencao"). MiniQuiz: 4 alternativas, "correta" é o índice começando em 0, com "explicacao".
9. Não use <Figura> nem imagens externas (o site ainda não tem imagens para esta aula). Use tabelas Markdown e os interativos.
10. Interativos: use só props que aparecem na referência; funções como texto ("2*x + 1"). Use variáveis só se declaradas em "parametros".`;
  if (!erros) return base;
  return `${base}

## Correção
Você já escreveu a versão abaixo, mas a checagem automática encontrou estes problemas. Corrija TODOS e devolva a aula inteira corrigida (só o MDX).
Problemas:
- ${erros.erros.join("\n- ")}

Versão anterior:
${erros.mdx}`;
}

export const ESQUEMA_QUESTOES = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      dificuldade: { type: "STRING", enum: ["facil", "medio", "dificil"] },
      assunto: { type: "STRING" },
      enunciado: { type: "STRING" },
      alternativas: { type: "ARRAY", items: { type: "STRING" }, minItems: 5, maxItems: 5 },
      correta: { type: "STRING", enum: ["A", "B", "C", "D", "E"] },
      explicacao: { type: "STRING" },
    },
    required: ["dificuldade", "assunto", "enunciado", "alternativas", "correta", "explicacao"],
    propertyOrdering: ["dificuldade", "assunto", "enunciado", "alternativas", "correta", "explicacao"],
  },
};

export function promptQuestoes(
  a: AulaCompleta,
  textoAula: string,
  assuntos: string[],
  faltam: Record<"facil" | "medio" | "dificil", number>,
  jaExistem: string[],
) {
  const pedido = Object.entries(faltam)
    .filter(([, n]) => n > 0)
    .map(([d, n]) => `${n} ${d === "facil" ? "fáceis" : d === "medio" ? "médias" : "difíceis"}`)
    .join(", ");
  return `${contexto(a)}

Abaixo está o texto da aula. Escreva questões de múltipla escolha sobre ela, no estilo do vestibular da UFRGS: ${pedido}.

Regras:
- Cada questão tem 5 alternativas (sem "A)" na frente), só UMA correta, e "correta" é a letra dela.
- "assunto" é exatamente um destes: ${JSON.stringify(assuntos)}. Distribua entre todos.
- Dificuldade: "facil" = aplicação direta de um conceito; "medio" = dois passos ou interpretação; "dificil" = vários passos, situação-problema ou pegadinha conceitual, no nível mais alto da aula. Algumas questões em contexto de obra/engenharia, quando couber naturalmente.
- Alternativas erradas plausíveis: cada uma deve vir de um erro comum (conta trocada, esquecer um passo, confundir conceito).
- "explicacao": resolução passo a passo e por que os erros comuns levam às outras alternativas. NÃO cite letras (nada de "alternativa C"): fale do valor ou da ideia.
- Confira cada conta e cada contagem com cuidado, caso a caso (não estime padrões). Prefira questões cuja resposta você tem certeza absoluta. Se não tiver certeza do gabarito, não use a questão.
- Escreva com acentuação normal do português.
- Texto em Markdown curto; fórmulas em $...$ (KaTeX). Decimal brasileiro em fórmula: 2{,}5. Não use imagens.
- Não repita questões parecidas com estas que já existem: ${jaExistem.length ? jaExistem.map((e) => JSON.stringify(e.slice(0, 120))).join("; ") : "(nenhuma)"}.

Texto da aula:
${textoAula}`;
}

export function promptVerificacao(a: AulaCompleta, questoes: { enunciado: string; alternativas: string[] }[]) {
  const corpo = questoes
    .map((q, i) => `Questão ${i + 1}\n${q.enunciado}\n${q.alternativas.map((t, j) => `${"ABCDE"[j]}) ${t}`).join("\n")}`)
    .join("\n\n");
  return `Você é um revisor rigoroso de provas de ${a.materia.nome}. Resolva cada questão abaixo do zero, com cuidado, e diga a letra correta.
- Para qualquer conta, contagem ou verificação numérica, CONFIRA rodando código Python (use a ferramenta de execução de código). Não confie em conta de cabeça.
- Se nenhuma alternativa estiver certa, se houver mais de uma certa, ou se o enunciado for ambíguo, incompleto, tiver erro de conteúdo, erro de português, palavra trocada ou frase sem sentido, a resposta é "?". Seja exigente: questão mal escrita também é "?".
- Termine a resposta com UMA linha exatamente neste formato (uma entrada por questão, na ordem):
RESPOSTAS: 1=A; 2=?; 3=C

${corpo}`;
}

/** Lê a linha "RESPOSTAS: 1=A; 2=?; ..." do revisor. */
export function lerRespostas(texto: string): Map<number, string> {
  const linha = [...texto.matchAll(/RESPOSTAS:\s*(.+)/gi)].pop()?.[1] ?? "";
  const mapa = new Map<number, string>();
  for (const m of linha.matchAll(/(\d+)\s*=\s*([A-E?])/gi)) mapa.set(Number(m[1]), m[2].toUpperCase());
  return mapa;
}
