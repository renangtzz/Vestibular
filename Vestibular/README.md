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
      materias/            lista, matéria (módulos por nível), módulo (10 aulas)
      exercicios/          placeholder → etapa 4
      cronograma/          placeholder → etapa 6
      configuracoes/       tema, pesos, sair
    login/                 entrar / primeiro acesso (server actions em acoes.ts)
    auth/confirmar/        destino do link de confirmação de e-mail
    manifest.ts            PWA (instalar no celular)
  components/              navegação, tema, peças de UI (Cartao, Barra, Anel, SeloNivel…)
  data/curriculo.ts        FONTE ÚNICA do currículo (matérias, módulos, aulas)
  lib/
    supabase/              clientes do navegador, do servidor e do proxy
    ai/gemini.ts           acesso ao Gemini (servidor)
  proxy.ts                 renova a sessão e manda para /login quem não está logado
supabase/migrations/
  0001_esquema.sql         tabelas, RLS, usuário único, permissões
  0002_seed_curriculo.sql  GERADO: matérias e módulos (e aulas, quando existirem)
scripts/gerar-seed.ts      gera o 0002 a partir de src/data/curriculo.ts
content/                   aulas em MDX (etapa 7): content/<materia>/mNN/aNN.mdx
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
| `questions` | questão de múltipla escolha (até 5 alternativas), dificuldade, explicação | etapa 7 |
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
| 2. Currículo | `src/data/curriculo.ts` (campo `aulas` de cada módulo), `npm run gerar-seed`, rodar o 0002 no Supabase; página da aula em `src/app/(app)/materias/[slug]/[modulo]/[aula]/` | A página do módulo já lista as aulas quando `aulas` existir. Aulas "Exercícios/Revisão/Simulado" usam `tipo` ≠ `conteudo` e viram atividades automáticas. |
| 3. Interativos | `src/components/interativos/` | KaTeX, gráficos SVG/Canvas, three.js. Usados dentro do MDX das aulas. |
| 4. Exercícios | `src/app/(app)/exercicios/`, tabelas `questions`, `quiz_sessions`, `attempts`, `question_reports` | Sorteio: 10/10/10 por dificuldade por aula, evitando questões vistas recentemente (`attempts_user_question_idx`). |
| 5. % de preparo | Painel (`src/app/(app)/page.tsx`, `preparo` hoje é 0), `profiles.subject_weights` | Domínio por aula com pesos fácil 0,5 / médio 1 / difícil 1,5; decaimento após 30 dias. |
| 6. Cronograma | `src/app/(app)/cronograma/`, tabelas `study_plans`, `plan_items` | Revisões 1, 7 e 30 dias depois. |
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
