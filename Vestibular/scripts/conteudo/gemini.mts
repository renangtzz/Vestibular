/**
 * Chamada ao Gemini para os scripts de produção de conteúdo (etapa 7).
 * Lê GEMINI_API_KEY do ambiente ou do arquivo .env.local. A chave nunca vai
 * para o repositório.
 *
 * Plano gratuito (dez/2026, por projeto): os modelos Flash têm só 20 pedidos
 * por dia e 5 por minuto cada; os Flash Lite têm 500 por dia e 15 por minuto.
 * Por isso cada tarefa usa uma LISTA de modelos: quando a cota do dia de um
 * acaba (ou ele fica sobrecarregado), passa para o próximo. Quando todos
 * acabam, lança CotaEsgotada e o script para, salvando o que já fez.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dirname, "..", "..");

function carregarEnvLocal() {
  const arq = join(raiz, ".env.local");
  if (!existsSync(arq)) return;
  for (const linha of readFileSync(arq, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(linha);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
carregarEnvLocal();

const lista = (v: string | undefined, padrao: string[]) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : padrao);

/** Modelos por tarefa, do preferido ao reserva. Pode trocar por variável de ambiente. */
export const MODELOS = {
  aula: lista(process.env.GEMINI_MODELOS_AULA, ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-4-hydrogen", "gemini-3-flash-preview"]),
  questoes: lista(process.env.GEMINI_MODELOS_QUESTOES, ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]),
  verificacao: lista(process.env.GEMINI_MODELOS_VERIFICACAO, ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemma-4-31b-it"]),
};

/** Pedidos por minuto do plano gratuito (para espaçar as chamadas). */
const RPM: Record<string, number> = {
  "gemini-3.5-flash-lite": 15,
  "gemini-3.1-flash-lite": 15,
  "gemma-4-31b-it": 30,
};

export class CotaEsgotada extends Error {}
/** Modelo momentaneamente sobrecarregado (503) ou no limite por minuto. */
class Indisponivel extends Error {}

export const uso: Record<string, number> = {};
const esgotados = new Set<string>(); // sem cota até amanhã
const pausados = new Map<string, number>(); // sobrecarregado: volta a tentar depois deste horário
/** Quanto tempo, no total, esperar por modelos sobrecarregados antes de desistir (min). */
const PACIENCIA_MS = Number(process.env.GEMINI_PACIENCIA_MIN ?? 60) * 60_000;
let esperado = 0;
const ultimaChamada: Record<string, number> = {};

interface Opcoes {
  /** JSON Schema (subconjunto OpenAPI) para resposta estruturada. */
  esquema?: object;
  temperatura?: number;
  sistema?: string;
  /** Deixa o modelo rodar Python para conferir contas (code execution). */
  codigo?: boolean;
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function chamar(modelo: string, prompt: string, op: Opcoes): Promise<string> {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) throw new Error("GEMINI_API_KEY não configurada (coloque em .env.local).");
  const gemma = modelo.startsWith("gemma");
  const corpo = {
    // Gemma não aceita systemInstruction nem JSON estruturado: vai tudo no texto.
    ...(op.sistema && !gemma ? { systemInstruction: { parts: [{ text: op.sistema }] } } : {}),
    ...(op.codigo && !gemma ? { tools: [{ codeExecution: {} }] } : {}),
    contents: [{ role: "user", parts: [{ text: gemma && op.sistema ? `${op.sistema}\n\n${prompt}` : prompt }] }],
    generationConfig: {
      temperature: op.temperatura ?? 0.7,
      maxOutputTokens: 65536,
      ...(op.esquema && !gemma ? { responseMimeType: "application/json", responseSchema: op.esquema } : {}),
    },
  };

  let sobrecarga = 0;
  for (let tentativa = 1; ; tentativa++) {
    const intervalo = 60_000 / (RPM[modelo] ?? 5) + 500;
    const desde = Date.now() - (ultimaChamada[modelo] ?? 0);
    if (desde < intervalo) await espera(intervalo - desde);
    ultimaChamada[modelo] = Date.now();
    uso[modelo] = (uso[modelo] ?? 0) + 1;

    let resp: Response;
    try {
      resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: JSON.stringify(corpo),
        signal: AbortSignal.timeout(300_000),
      });
    } catch (e) {
      if (tentativa <= 3) continue;
      throw e;
    }
    if (resp.ok) {
      const json = await resp.json();
      const cand = json.candidates?.[0];
      const texto: string =
        cand?.content?.parts?.map((p: { text?: string; thought?: boolean }) => (p.thought ? "" : p.text ?? "")).join("") ?? "";
      if (cand?.finishReason === "MAX_TOKENS") throw new Error("Resposta cortada (MAX_TOKENS)");
      if (!texto.trim()) throw new Error(`Resposta vazia (finishReason: ${cand?.finishReason ?? "?"})`);
      return texto;
    }
    const erro = await resp.text();
    if (resp.status === 429) {
      if (/PerDay|per day|daily|RequestsPerDay/i.test(erro)) throw new CotaEsgotada(modelo);
      if (tentativa > 4) throw new Indisponivel(`${modelo} (limite por minuto)`);
      const seg = Number(/"retryDelay":\s*"(\d+)/.exec(erro)?.[1] ?? 20);
      await espera((seg + 2) * 1000);
      continue;
    }
    if (resp.status === 503 || resp.status === 500 || resp.status === 502 || resp.status === 504) {
      // "high demand": espera um pouco; depois de várias, deixa este modelo e tenta o próximo.
      if (++sobrecarga > 2) throw new Indisponivel(`${modelo} (sobrecarregado)`);
      await espera(15_000 * sobrecarga);
      continue;
    }
    throw new Error(`Gemini (${modelo}) respondeu ${resp.status}: ${erro.slice(0, 300)}`);
  }
}

/**
 * Tenta os modelos da lista em ordem; devolve o texto e o modelo que respondeu.
 * Sobrecarregado → pausa esse modelo por 5 min e tenta o próximo; se todos
 * estiverem pausados, espera (até GEMINI_PACIENCIA_MIN no total).
 */
export async function gemini(modelos: string[], prompt: string, op: Opcoes = {}): Promise<{ texto: string; modelo: string }> {
  for (;;) {
    for (const modelo of modelos) {
      if (esgotados.has(modelo) || (pausados.get(modelo) ?? 0) > Date.now()) continue;
      try {
        return { texto: await chamar(modelo, prompt, op), modelo };
      } catch (e) {
        if (e instanceof CotaEsgotada) {
          console.log(`    · ${modelo}: cota do dia esgotada`);
          esgotados.add(modelo);
        } else if (e instanceof Indisponivel) {
          console.log(`    · ${e.message}: tentando outro modelo`);
          pausados.set(modelo, Date.now() + 5 * 60_000);
        } else throw e;
      }
    }
    const vivos = modelos.filter((m) => !esgotados.has(m));
    if (!vivos.length) throw new CotaEsgotada(`cota do dia esgotada em ${modelos.join(", ")}`);
    const volta = Math.min(...vivos.map((m) => pausados.get(m) ?? 0)) - Date.now();
    if (esperado + volta > PACIENCIA_MS) throw new CotaEsgotada(`modelos sobrecarregados há muito tempo: ${vivos.join(", ")}`);
    if (volta > 0) {
      console.log(`    … todos ocupados, esperando ${Math.ceil(volta / 60_000)} min`);
      esperado += volta;
      await espera(volta);
    }
  }
}

/** Tira cercas de código (```mdx ... ```) que o modelo às vezes coloca. */
export function semCercas(texto: string): string {
  const t = texto.trim();
  const m = /^```[a-zA-Z]*\s*\n([\s\S]*?)\n```$/.exec(t);
  return (m ? m[1] : t).trim() + "\n";
}

/** Extrai JSON de uma resposta (útil para modelos sem modo JSON). */
export function lerJson<T>(texto: string): T {
  const t = semCercas(texto);
  const ini = t.search(/[[{]/);
  const fim = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  return JSON.parse(t.slice(ini, fim + 1)) as T;
}
