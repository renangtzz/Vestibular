import "server-only";

/**
 * Ponto único de acesso ao Gemini (Google AI Studio).
 * Etapa 7 usa isto para gerar aulas e questões. A chave fica só em
 * GEMINI_API_KEY (variável de ambiente do servidor), nunca no repositório.
 */
export function geminiConfigurado(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function gerarTexto(prompt: string): Promise<string> {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) throw new Error("GEMINI_API_KEY não configurada.");
  const modelo = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    },
  );
  if (!resp.ok) throw new Error(`Gemini respondeu ${resp.status}: ${await resp.text()}`);
  const json = await resp.json();
  return json.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}
