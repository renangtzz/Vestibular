# Rumo à UFRGS · Sistema de Estudos

Site pessoal de estudos para acompanhar as aulas de **Engenharia Civil na UFRGS**:
Matemática, Física, Química, Português, História e Geografia, do zero ao nível
universitário, com exercícios, % de preparo e cronograma.

Usuário único: Renan. Plano completo (8 etapas): ver o documento "Plano de ação:
Sistema de Estudos UFRGS (Eng. Civil)" no projeto do Claude.

## Stack

| Parte | Tecnologia |
|---|---|
| Site | Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind CSS 4 |
| Banco e login | Supabase (Postgres + Auth), projeto `vestibular-ufrgs` (ref `ekayobjscshnqrkcyflp`), org "Estudos UFRGS" da conta renangtzz |
| Hospedagem | Vercel |
| Conteúdo gerado por IA | Gemini (Google AI Studio), só no servidor/scripts |

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha as chaves (veja abaixo)
npm run dev                  # http://localhost:3000
```

Sem `.env.local` o site abre em **modo de visualização** (sem login e sem salvar nada),
útil para mexer no visual.

Variáveis (`.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase >
  Project Settings > API Keys. A chave publishable é pública por natureza.
- `GEMINI_API_KEY` e `GEMINI_MODEL`: só no servidor. Nunca use `NEXT_PUBLIC_` nem faça commit.

Scripts: `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`,
`npm run gerar-seed`.

## Estrutura

```
src/
  app/
    (app)/                 telas com menu (exigem login)
      page.tsx             Painel: % de preparo, matérias, atalhos
      materias/            lista > matéria (módulos por nível) > módulo (10 aulas) > aula
      materias/acoes.ts    marcar aula concluída, registrar tempo de estudo
      modelo-de-aula/      mostra o formato padrão de aula (content/_modelo.mdx)
      interativos/         catálogo ao vivo dos componentes interativos (content/_interativos.mdx)
      exercicios/          montar lista, histórico; sessao/ = quiz e resultado; acoes.ts = sortear, responder, finalizar
      cronograma/          placeholder → etapa 6
      configuracoes/       tema, pesos, sair
    login/                 entrar / primeiro acesso (server actions em acoes.ts)
    auth/confirmar/        destino do link de confirmação de e-mail
    manifest.ts            PWA (instalar no celular)
  components/              navegação, tema, peças de UI (Cartao, Barra, Anel, SeloNivel…)
  data/curriculo.ts        FONTE ÚNICA do currículo (matérias, módulos, tipos de aula, navegação)
  data/aulas/<materia>.ts  títulos das 940 aulas (10 por módulo)
  data/conteudo.gerado.ts  GERADO: quais aulas já têm texto (npm run gerar-indice, roda sozinho no dev/build)
  components/aula/         blocos das aulas (Destaque, Exemplo, Figura, MiniQuiz, Resumo, Cartoes) e botão de concluir
  components/interativos/  gráficos, simulações de física, 3D (three.js), tabela periódica, mapas, linha do tempo, climograma, pirâmide etária, análise sintática, cartões; referência em content/INTERATIVOS.md
  mdx-components.tsx       componentes liberados dentro dos .mdx (blocos + interativos) e CSS do KaTeX
  lib/progresso.ts         progresso do usuário nas aulas (lesson_progress)
  lib/exercicios.ts        motor de exercícios: configuração, sessões, correção, histórico
  lib/texto-rico.ts        Markdown curto + $LaTeX$ (KaTeX) → HTML, para as questões
  components/exercicios/   montador de lista, quiz, resultado, botão de começar das aulas
  lib/preparo/             % de preparo: calculo.ts (médias, pesos, pontos fracos; puro) e dados.ts (lê painel_preparo)
  components/preparo/      gráfico de evolução, pesos (Ajustes), botão "Pôr no cronograma"
  lib/
    supabase/              clientes do navegador, do servidor e do proxy
    ai/gemini.ts           acesso ao Gemini (servidor)
  proxy.ts                 renova a sessão e manda para /login quem não está logado
supabase/migrations/
  0001_esquema.sql         tabelas, RLS, usuário único, permissões
  0002_seed_curriculo.sql  GERADO: matérias, módulos e as 940 aulas
  0003_progresso_aulas.sql funções registrar_estudo e marcar_aula
  0004_motor_exercicios.sql gabarito escondido, sortear_questoes, responder_questao, correcao_quiz, estoque_questoes
  0005_banco_questoes.sql  GERADO: questões de content/questoes/ (npm run gerar-questoes)
  0006_cronograma.sql      colunas do cronograma (revisões, itens presos, um plano ativo)
  0007_preparo.sql         % de preparo: dominio_aulas e painel_preparo
scripts/gerar-seed.ts      gera o 0002 a partir de src/data/curriculo.ts
scripts/gerar-sql-questoes.ts  valida content/questoes/ e gera o SQL das questões
scripts/conteudo/          etapa 7: gerador de aulas e questões com o Gemini (gerar-conteudo), checagens e envio ao Supabase (enviar-questoes)
content/questoes/          banco de questões em JSON, uma por aula (formato em content/questoes/README.md)
content/                   aulas em MDX (etapa 7): content/<materia>/mNN/aNN.mdx; formato em content/README.md e content/_modelo.mdx
```

## Banco de dados

Princípio: **o currículo é código** (versionado em `src/data/curriculo.ts` e `content/`)
e **o progresso é banco**. As tabelas de currículo existem no banco para as chaves
estrangeiras e consultas do motor de exercícios e do % de preparo.

| Tabela | O que guarda | Quem escreve |
|---|---|---|
| `subjects` | matéria, peso no % geral, nomes dos níveis | seed |
| `modules` | módulo (id `matematica-m01`), nível 1 a 3 | seed |
| `lessons` | aula (id `matematica-m01-a03`), tipo: conteudo, exercicios, revisao, simulado | seed (etapa 2) |
| `questions` | questão de múltipla escolha (até 5 alternativas), dificuldade, explicação; `codigo` estável. O site não lê `correct_index` nem `explanation`: a correção vem de `responder_questao`/`correcao_quiz` | `content/questoes/` → 0005 (etapa 4: exemplos; etapa 7: o resto) |
| `profiles` | nome, tema, pesos personalizados, data de início das aulas | trigger + site |
| `lesson_progress` | aula vista / concluída, tempo de estudo | site |
| `quiz_sessions`, `attempts` | cada lista e cada resposta | etapa 4 |
| `question_reports` | "esta questão está errada" | etapa 4 |
| `study_plans`, `plan_items` | cronograma e itens por dia | etapa 6 |
| `app_config` | `max_users` (1): trava de cadastro | só pelo SQL |

Segurança: RLS ligado em tudo. Currículo e questões: só leitura para quem está logado.
Dados do usuário: cada um só vê o que é seu (`user_id = auth.uid()`).

**Usuário único:** o trigger `limitar_cadastro` recusa cadastros depois do primeiro.
O Renan usa "Primeiro acesso? Criar a conta" uma vez, confirma o e-mail, e o cadastro
fecha. Para liberar outra pessoa no futuro: `update public.app_config set max_users = 2;`

**Aplicar migrações:** cole o arquivo no SQL Editor do Supabase e rode (os dois
arquivos podem ser rodados de novo sem estragar nada). Com a CLI: `supabase db push`.

## Deploy (Vercel)

Projeto importado do GitHub `renangtzz/Vestibular`; cada push na `main` publica.
Variáveis na Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
(e `GEMINI_API_KEY` na etapa 7). No Supabase, em Authentication > URL Configuration,
o Site URL e os Redirect URLs precisam apontar para o domínio da Vercel
(`https://<dominio>/auth/confirmar`).

## Como as próximas etapas se encaixam

| Etapa | Onde mexer | Observações |
|---|---|---|
| 2. Currículo (feita) | `src/data/aulas/`, `src/data/curriculo.ts`, página da aula em `src/app/(app)/materias/[slug]/[modulo]/[aula]/` | O tipo sai do título: começa com "Exercícios", "Revisão" ou "Simulado" → atividade automática; `aulasCobertas()` diz quais aulas de conteúdo cada atividade cobre (módulo, nível ou matéria). |
| 3. Interativos (feita) | `src/components/interativos/` (exportados em `index.ts` e liberados no MDX por `src/mdx-components.tsx`), catálogo em `/interativos` | Fórmulas `$...$` e `$$...$$` com KaTeX (`remark-math` + `rehype-katex` em `next.config.ts`). Gráficos em SVG medidos em pixels reais (legíveis no celular); funções chegam como texto (`expressao.ts`), porque o MDX roda no servidor. three.js e o mapa-múndi só baixam quando a aula usa. Opções de cada componente: `content/INTERATIVOS.md`. |
| 4. Exercícios (feita) | `src/app/(app)/exercicios/`, `src/lib/exercicios.ts`, `src/components/exercicios/`, migration 0004 | Modos: aula, lista personalizada, lista do módulo, revisão (erros primeiro) e simulado (3 min por questão, correção no fim). Sorteio evita questões vistas nos últimos 7 dias e intercala aulas e dificuldades. Para a etapa 5: `attempts.is_correct` + `questions.difficulty` por aula. |
| 5. % de preparo (feita) | Painel (`src/app/(app)/page.tsx`), `src/lib/preparo/`, `src/components/preparo/`, Ajustes (pesos em `profiles.subject_weights`), migration 0007 | Domínio por aula (SQL `dominio_aulas`): últimas 20 questões, fácil 0,5 / médio 1 / difícil 1,5, confiança até peso 10, aula concluída sem treino = 25%, cai 0,5%/dia após 30 dias sem atividade (mínimo metade). Matéria/módulo = média das aulas de conteúdo; geral = média ponderada pelos pesos. Painel: anel, matérias com mapa de módulos, evolução de 12 semanas, pontos fracos (aulas e assuntos) e "Para revisar" (agenda revisão no cronograma). |
| 6. Cronograma (feita) | `src/app/(app)/cronograma/`, `src/lib/cronograma/`, tabelas `study_plans`, `plan_items`, migration 0006 | Revisões 1, 7 e 30 dias depois. |
| 7. Conteúdo | `content/<materia>/mNN/aNN.mdx`, inserts em `questions`, `src/lib/ai/gemini.ts` | Chave Gemini só como segredo. Plano gratuito tem limite diário: gerar em lotes. |
| 8. Polimento | PWA (`src/app/manifest.ts`), acessibilidade, desempenho | |

## Visual

Tema escuro (padrão) e claro, trocados em Ajustes. Tokens em `src/app/globals.css`
(`--fundo`, `--superficie`, `--marca`, `--nivel-1/2/3`…). Níveis: verde (1),
azul (2), roxo (3). Fontes: Space Grotesk (títulos), IBM Plex Sans (texto),
IBM Plex Mono (números e rótulos).

## Observação sobre o Next.js 16

`middleware` agora se chama `proxy` (`src/proxy.ts`). Cache Components está ligado:
tudo que lê cookies, sessão ou hora atual precisa estar dentro de `<Suspense>`
(veja `Saudacao` e `Conta`). A documentação da versão instalada fica em
`node_modules/next/dist/docs/`.
