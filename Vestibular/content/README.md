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
