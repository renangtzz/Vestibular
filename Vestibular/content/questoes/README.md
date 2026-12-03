# Banco de questões

Um arquivo JSON por aula: `content/questoes/<materia>/mNN-aNN.json`.

```json
{
  "aula": "matematica-m01-a01",
  "questoes": [
    {
      "dificuldade": "facil",            // facil | medio | dificil
      "assunto": "valor posicional",     // assunto da aula (o mesmo texto de meta.assuntos no MDX)
      "enunciado": "Markdown curto com $fórmulas$ em LaTeX",
      "alternativas": ["A", "B", "C", "D", "E"],   // 5, como na UFRGS
      "correta": "C",                    // letra A–E (ou índice 0–4)
      "explicacao": "Por que a certa é certa e onde as erradas erram",
      "imagem": "/questoes/arquivo.svg", // opcional
      "fonte": "manual"                  // opcional (padrão: manual)
    }
  ]
}
```

- Meta: 30 questões por aula de conteúdo, 10 de cada dificuldade.
- Cada questão recebe um código estável (`matematica-m01-a01-f01`: aula, letra da dificuldade e ordem dentro dela). **Não reordene nem apague questões de um arquivo já publicado**: acrescente no fim. Para tirar uma questão do ar, use `"ativa": false`.
- Texto aceita `**negrito**`, `*itálico*`, `$fórmula$` e `$$fórmula em destaque$$`. Em JSON, a barra do LaTeX vai dobrada: `\\dfrac{a}{b}`.

Para levar ao banco:

```bash
npm run gerar-questoes                       # todas → supabase/migrations/0005_banco_questoes.sql
npm run gerar-questoes -- fisica             # só uma matéria → supabase/questoes/fisica.sql
```

Rode o SQL gerado no SQL Editor do Supabase. Pode rodar de novo: atualiza as questões pelo código, sem duplicar.
