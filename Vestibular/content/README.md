# Conteúdo das aulas

Uma aula de conteúdo = um arquivo `content/<materia>/mNN/aNN.mdx`
(ex.: `content/matematica/m01/a03.mdx` = Matemática, módulo 1, aula 3).
O título da aula vem de `src/data/aulas/<materia>.ts`, não do arquivo.

Aulas cujo título começa com "Exercícios", "Revisão" ou "Simulado" **não têm
arquivo**: são atividades automáticas montadas pelo motor de exercícios
com as questões das aulas que cobrem (veja `aulasCobertas` em `src/data/curriculo.ts`).

## Formato padrão

Siga `content/_modelo.mdx` (visível no site em `/modelo-de-aula`):

1. `export const meta = { objetivos, duracaoMin, assuntos, preRequisitos? }`.
   Os `assuntos` são os mesmos do campo `topic` das questões da aula.
2. **Para que serve**, com um exemplo da Engenharia Civil (`<Destaque tipo="engenharia">`).
3. Explicação em partes curtas, uma `##` por parte, com fórmulas (`$...$` e
   `$$...$$`), imagens (`<Figura>`) e interativos (`<Grafico>`, `<Mapa>`,
   `<Molecula3D>`...). Lista completa e opções em `content/INTERATIVOS.md`;
   exemplos ao vivo em `/interativos`. Meta: pelo menos um interativo por aula.
4. Exemplos resolvidos (`<Exemplo titulo="...">`).
5. Uma ou duas perguntas rápidas no meio (`<MiniQuiz>`).
6. `<Resumo>` e `<Cartoes itens={[...]}>` no fim.

Imagens: só de uso livre com crédito (Wikimedia Commons) ou próprias em
`public/aulas/<materia>/`.

Ao salvar um `.mdx`, `npm run dev` e `npm run build` atualizam sozinhos o índice
`src/data/conteudo.gerado.ts` (ou rode `npm run gerar-indice`).

## Produção com o Gemini (etapa 7)

As aulas e as questões são escritas pelo Gemini (chave grátis do Google AI Studio)
com `scripts/conteudo/`:

```bash
npm run gerar-conteudo -- matematica 1     # um módulo (ou: matematica 1 3 = uma aula; todas = tudo)
npm run gerar-questoes -- matematica       # SQL das questões para o SQL Editor
npm run enviar-questoes                    # ou: envia direto ao Supabase (precisa da chave secreta)
```

- Chave em `.env.local` (`GEMINI_API_KEY=...`), nunca no repositório.
- Cada aula passa por checagens automáticas (`scripts/conteudo/validar.mts`): compila e
  renderiza com os componentes reais, fórmulas KaTeX válidas, seções obrigatórias,
  funções dos gráficos, acentuação. Se falhar 3 vezes, o rascunho vai para `.geracao/`.
- Cada questão é resolvida de novo por **dois revisores** (outros modelos, conferindo as
  contas com Python) e só entra se os dois chegarem ao mesmo gabarito. As alternativas são
  embaralhadas para o gabarito ficar equilibrado entre A e E.
- Cota grátis (dez/2026): modelos Flash ~20 pedidos/dia cada (usados nas aulas), Flash Lite
  500/dia (questões e revisão). O script pula o que já existe e para quando a cota acaba.
- Produção diária automática: `.github/workflows/gerar-conteudo.yml` (na raiz do repositório)
  roda todo dia às 06:30, faz commit na main e envia as questões ao Supabase.
- Prompts (o que se pede ao Gemini): `scripts/conteudo/prompts.mts`.
