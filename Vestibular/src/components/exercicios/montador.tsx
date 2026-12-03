"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Play } from "lucide-react";
import { MATERIAS, aulaId } from "@/data/curriculo";
import { estoque, iniciarQuiz } from "@/app/(app)/exercicios/acoes";
import type { Dificuldade, Foco, LinhaEstoque } from "@/lib/exercicios";
import { Escolhas } from "./escolhas";

const DIFS: { valor: Dificuldade; rotulo: string }[] = [
  { valor: "facil", rotulo: "Fácil" },
  { valor: "medio", rotulo: "Médio" },
  { valor: "dificil", rotulo: "Difícil" },
];
const FOCOS: { valor: Foco; rotulo: string; dica: string }[] = [
  { valor: "novas", rotulo: "Questões novas", dica: "Evita as que você viu nos últimos 7 dias" },
  { valor: "misto", rotulo: "Erros primeiro", dica: "Começa pelas que você errou e completa com novas" },
  { valor: "erros", rotulo: "Só as que errei", dica: "Somente questões que você errou na última tentativa" },
];

/** Monta uma lista personalizada: matéria → módulos → aulas → assuntos → dificuldade. */
export function Montador({ logado }: { logado: boolean }) {
  const router = useRouter();
  const [materia, setMateria] = useState<string[]>([MATERIAS[0].slug]);
  const [modulos, setModulos] = useState<number[]>([1]);
  const [foraDaLista, setForaDaLista] = useState<string[]>([]);
  const [assuntos, setAssuntos] = useState<string[]>([]);
  const [difs, setDifs] = useState<Dificuldade[]>(["facil", "medio", "dificil"]);
  const [qtd, setQtd] = useState<number[]>([10]);
  const [foco, setFoco] = useState<Foco[]>(["novas"]);
  const [linhas, setLinhas] = useState<Record<string, LinhaEstoque[]>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const m = MATERIAS.find((x) => x.slug === materia[0])!;

  useEffect(() => {
    if (!logado || linhas[m.slug]) return;
    let ativo = true;
    estoque(`${m.slug}-`).then((r) => ativo && setLinhas((l) => ({ ...l, [m.slug]: r })));
    return () => {
      ativo = false;
    };
  }, [logado, m.slug, linhas]);

  const aulasDosModulos = useMemo(
    () =>
      m.modulos
        .filter((mod) => modulos.includes(mod.numero))
        .flatMap((mod) => mod.aulas.filter((a) => a.tipo === "conteudo").map((a) => ({ id: aulaId(m.slug, mod.numero, a.numero), titulo: a.titulo, modulo: mod.numero }))),
    [m, modulos],
  );
  const aulas = aulasDosModulos.filter((a) => !foraDaLista.includes(a.id)).map((a) => a.id);
  const estoqueMateria = linhas[m.slug];
  const doFiltro = (estoqueMateria ?? []).filter((l) => aulas.includes(l.aula));
  const assuntosDisponiveis = [...new Set(doFiltro.map((l) => l.assunto).filter((a): a is string => Boolean(a)))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const assuntosValidos = assuntos.filter((a) => assuntosDisponiveis.includes(a));
  const casam = doFiltro.filter((l) => difs.includes(l.dificuldade) && (assuntosValidos.length === 0 || (l.assunto && assuntosValidos.includes(l.assunto))));
  const disponiveis = casam.reduce((s, l) => s + (foco[0] === "erros" ? l.erradas : l.total), 0);
  const nuncaVistas = casam.reduce((s, l) => s + l.total - l.vistas, 0);
  const porAula = new Map<string, number>();
  for (const l of estoqueMateria ?? []) porAula.set(l.aula, (porAula.get(l.aula) ?? 0) + l.total);

  function trocarMateria(v: string[]) {
    setMateria(v);
    setModulos([1]);
    setForaDaLista([]);
    setAssuntos([]);
  }

  function comecar() {
    setErro(null);
    iniciar(async () => {
      const r = await iniciarQuiz({ modo: "assunto", aulas, dificuldades: difs, assuntos: assuntosValidos, qtd: qtd[0], foco: foco[0] });
      if (!r.ok) return setErro(r.erro);
      router.push(`/exercicios/sessao?id=${r.id}`);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Escolhas rotulo="Matéria" opcoes={MATERIAS.map((x) => ({ valor: x.slug, rotulo: x.nome }))} valor={materia} aoMudar={trocarMateria} />

      <fieldset>
        <legend className="mb-2 flex w-full items-center justify-between text-sm font-medium text-texto-suave">
          <span>Módulos</span>
          <span className="flex gap-1">
            <button type="button" onClick={() => setModulos(m.modulos.map((x) => x.numero))} className="inline-flex h-9 items-center rounded-controle px-2 text-xs hover:bg-superficie-2 hover:text-texto">Todos</button>
            <button type="button" onClick={() => setModulos([])} className="inline-flex h-9 items-center rounded-controle px-2 text-xs hover:bg-superficie-2 hover:text-texto">Nenhum</button>
          </span>
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {m.modulos.map((mod) => {
            const on = modulos.includes(mod.numero);
            return (
              <button
                key={mod.numero}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => setModulos(on ? modulos.filter((x) => x !== mod.numero) : [...modulos, mod.numero])}
                className={`flex min-h-11 items-center gap-3 rounded-controle border px-3 py-2 text-left text-sm transition-colors duration-150 ${
                  on ? "border-marca bg-marca/10 text-texto" : "border-borda text-texto-suave hover:border-marca"
                }`}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--nivel-${mod.nivel})` }} aria-hidden />
                <span className="font-mono text-xs tabular-nums text-texto-fraco">M{mod.numero}</span>
                <span className="min-w-0 flex-1 truncate">{mod.titulo}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {aulasDosModulos.length > 0 && (
        <details className="group rounded-cartao border border-borda">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm">
            <span>Aulas: <span className="text-texto-suave">{aulas.length} de {aulasDosModulos.length} selecionadas</span></span>
            <ChevronDown size={16} className="text-texto-fraco transition-transform duration-150 group-open:rotate-180" aria-hidden />
          </summary>
          <div className="flex flex-wrap gap-2 border-t border-borda p-4">
            {aulasDosModulos.map((a) => {
              const on = !foraDaLista.includes(a.id);
              const n = porAula.get(a.id) ?? 0;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => setForaDaLista(on ? [...foraDaLista, a.id] : foraDaLista.filter((x) => x !== a.id))}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm transition-colors duration-150 ${
                    on ? "border-marca bg-marca/10 text-texto" : "border-borda text-texto-fraco hover:border-marca"
                  }`}
                >
                  {a.titulo}
                  {estoqueMateria && <span className="font-mono text-xs tabular-nums text-texto-fraco">{n}</span>}
                </button>
              );
            })}
          </div>
        </details>
      )}

      {assuntosDisponiveis.length > 1 && (
        <Escolhas
          rotulo="Assuntos (nenhum marcado = todos)"
          multiplo
          opcoes={assuntosDisponiveis.map((a) => ({ valor: a, rotulo: a }))}
          valor={assuntosValidos}
          aoMudar={setAssuntos}
        />
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Escolhas rotulo="Dificuldade" multiplo opcoes={DIFS} valor={difs} aoMudar={setDifs} />
        <Escolhas rotulo="Questões" opcoes={[5, 10, 20, 30].map((n) => ({ valor: n, rotulo: String(n) }))} valor={qtd} aoMudar={setQtd} />
      </div>
      <Escolhas rotulo="Quais questões" opcoes={FOCOS} valor={foco} aoMudar={setFoco} />

      <div className="flex flex-col gap-3 border-t border-borda pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-texto-suave" aria-live="polite">
          {!logado
            ? "Entre na sua conta para fazer exercícios."
            : !estoqueMateria
              ? "Contando questões…"
              : disponiveis === 0
                ? "Nenhuma questão com esses filtros ainda."
                : `${disponiveis} ${disponiveis === 1 ? "questão disponível" : "questões disponíveis"}${foco[0] !== "erros" ? `, ${nuncaVistas} nunca vistas` : ""}.`}
        </p>
        <button
          type="button"
          onClick={comecar}
          disabled={!logado || pendente || aulas.length === 0 || difs.length === 0}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-controle bg-marca px-6 font-medium text-marca-texto transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play size={18} aria-hidden /> {pendente ? "Sorteando questões…" : "Começar"}
        </button>
      </div>
      {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
    </div>
  );
}
