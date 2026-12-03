import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { createClient, getUsuario } from "@/lib/supabase/server";
import { aulasConcluidas, itensEntre, paraVisao, planoAtivo, resumoDoPlano, type ItemVisao } from "@/lib/cronograma/dados";
import { configPadrao } from "@/lib/cronograma/gerador";
import { diaDaSemana, formatar, hoje, horas, inicioDaSemana, inicioDoMes, somarDias, valido, NOMES_DIAS, type Dia } from "@/lib/cronograma/datas";
import { Assistente } from "@/components/cronograma/assistente";
import { BotaoExcluir, BotaoReorganizar, Calendario, ReorganizacaoAutomatica } from "@/components/cronograma/calendario";
import { Barra, Cabecalho, Cartao } from "@/components/ui";

export const metadata: Metadata = { title: "Cronograma" };

type Busca = Promise<{ semana?: string }>;

export default function Cronograma({ searchParams }: { searchParams: Busca }) {
  return (
    <>
      <Cabecalho titulo="Cronograma" descricao="Seu plano de estudos, dia a dia, com as matérias intercaladas e revisões 1, 7 e 30 dias depois de cada aula." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-cartao bg-superficie" />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  await connection(); // depende da data de hoje
  const hojeDia = hoje();
  const usuario = await getUsuario();
  if (!usuario) {
    return <Assistente inicial={configPadrao(hojeDia, null)} concluidas={[]} hoje={hojeDia} editando={false} podeSalvar={false} />;
  }

  const supabase = await createClient();
  const [plano, concluidas] = await Promise.all([planoAtivo(supabase), aulasConcluidas(supabase)]);
  if (!plano) {
    const { data: perfil } = await supabase.from("profiles").select("target_date").eq("user_id", usuario.id).maybeSingle();
    return (
      <>
        <p className="mb-6 max-w-2xl text-texto-suave">
          Responda três perguntas e o sistema monta o plano: as aulas seguem a ordem de cada matéria, as matérias se
          alternam ao longo do dia e as revisões aparecem sozinhas. Se você atrasar, o plano se refaz a partir de hoje.
        </p>
        <Assistente
          inicial={configPadrao(hojeDia, (perfil?.target_date as Dia | null) ?? null)}
          concluidas={[...concluidas]} hoje={hojeDia} editando={false} podeSalvar
        />
      </>
    );
  }

  const { semana: pedida } = await searchParams;
  const semana = inicioDaSemana(valido(pedida) ? pedida : hojeDia);
  const fimSemana = somarDias(semana, 6);
  const mes = inicioDoMes(semana);
  const fimMes = somarDias(inicioDoMes(somarDias(mes, 32)), -1);
  const [linhas, resumo, linhasMes] = await Promise.all([
    itensEntre(plano.id, semana, fimSemana),
    resumoDoPlano(plano.id, hojeDia, concluidas),
    itensEntre(plano.id, inicioDaSemana(mes), somarDias(inicioDaSemana(fimMes), 6)),
  ]);
  const itens = linhas.map((l) => paraVisao(l, concluidas)).filter((i): i is ItemVisao => i !== null);
  const doMes = linhasMes.map((l) => paraVisao(l, concluidas)).filter((i): i is ItemVisao => i !== null);
  const estuda = new Set(plano.config.diasSemana);
  const dias = Array.from({ length: 7 }, (_, k) => {
    const dia = somarDias(semana, k);
    return { dia, estudo: estuda.has(diaDaSemana(dia)), itens: itens.filter((i) => i.dia === dia) };
  });
  const deHoje = doMes.filter((i) => i.dia === hojeDia);
  const alvo = plano.config.alvo;
  const noPrazo = alvo && resumo.fim ? resumo.fim <= alvo : null;

  return (
    <>
      <ReorganizacaoAutomatica atrasados={resumo.atrasados} feitaHoje={plano.reorganizadoEm === hojeDia} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Cartao className="p-5">
          <p className="text-sm text-texto-suave">Aulas do plano</p>
          <p className="mt-1 font-titulo text-2xl font-semibold tabular-nums">{resumo.aulasFeitas}<span className="text-base text-texto-fraco"> / {resumo.aulasTotal}</span></p>
          <div className="mt-3"><Barra valor={resumo.aulasTotal ? (resumo.aulasFeitas / resumo.aulasTotal) * 100 : 0} rotulo="Aulas do plano concluídas" /></div>
        </Cartao>
        <Cartao className="p-5">
          <p className="text-sm text-texto-suave">Término previsto</p>
          <p className="mt-1 font-titulo text-2xl font-semibold">{resumo.fim ? formatar.completa(resumo.fim) : "—"}</p>
          {alvo && (
            <p className={`mt-1 text-sm ${noPrazo === false ? "text-aviso" : "text-sucesso"}`}>
              {noPrazo === false ? `Depois da data-alvo (${formatar.curta(alvo)})` : `Antes da data-alvo (${formatar.curta(alvo)})`}
            </p>
          )}
        </Cartao>
        <Cartao className="p-5">
          <p className="text-sm text-texto-suave">Hoje</p>
          <p className="mt-1 font-titulo text-2xl font-semibold tabular-nums">
            {deHoje.filter((i) => i.feito).length}<span className="text-base text-texto-fraco"> / {deHoje.length} itens</span>
          </p>
          <p className="mt-1 text-sm text-texto-fraco">
            {deHoje.length ? `${horas(deHoje.filter((i) => !i.feito).reduce((s, i) => s + i.minutos, 0))} restantes` : "Dia livre."}
            {resumo.atrasados > 0 && <span className="text-aviso"> · {resumo.atrasados} atrasados</span>}
          </p>
        </Cartao>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Semanas" className="flex items-center gap-1">
          <Link href={`/cronograma?semana=${somarDias(semana, -7)}`} aria-label="Semana anterior" className="grid size-11 place-items-center rounded-controle border border-borda hover:border-marca">
            <ChevronLeft size={18} aria-hidden />
          </Link>
          <Link href={`/cronograma?semana=${somarDias(semana, 7)}`} aria-label="Próxima semana" className="grid size-11 place-items-center rounded-controle border border-borda hover:border-marca">
            <ChevronRight size={18} aria-hidden />
          </Link>
          <h2 className="ml-2 font-titulo text-lg font-semibold">{formatar.curta(semana)} a {formatar.curta(fimSemana)}</h2>
          {semana !== inicioDaSemana(hojeDia) && (
            <Link href="/cronograma" className="ml-2 inline-flex h-11 items-center text-sm text-marca hover:underline">Hoje</Link>
          )}
        </nav>
        <div className="flex flex-wrap items-start gap-2">
          <BotaoReorganizar />
          <Link href="/cronograma/ajustar" className="inline-flex h-11 items-center gap-2 rounded-controle border border-borda px-4 text-sm font-medium hover:border-marca">
            <SlidersHorizontal size={16} aria-hidden /> Ajustar plano
          </Link>
        </div>
      </div>

      <p className="mb-3 text-xs text-texto-fraco pointer-coarse:hidden">Arraste um item para outro dia. Itens movidos à mão ficam no lugar quando o plano se reorganiza.</p>
      <Calendario dias={dias} hoje={hojeDia} minutosPorDia={plano.config.minutosPorDia} podeEditar />

      <Mes mes={mes} fimMes={fimMes} semana={semana} hojeDia={hojeDia} itens={doMes} estuda={estuda} />

      <div className="mt-8 border-t border-borda pt-4"><BotaoExcluir /></div>
    </>
  );
}

function Mes({ mes, fimMes, semana, hojeDia, itens, estuda }: { mes: Dia; fimMes: Dia; semana: Dia; hojeDia: Dia; itens: ItemVisao[]; estuda: Set<number> }) {
  const primeiro = inicioDaSemana(mes);
  const semanas: Dia[] = [];
  for (let s = primeiro; s <= fimMes; s = somarDias(s, 7)) semanas.push(s);
  const anterior = inicioDaSemana(somarDias(mes, -1));
  const proximo = inicioDaSemana(somarDias(fimMes, 1)) <= fimMes ? somarDias(inicioDaSemana(somarDias(fimMes, 1)), 7) : inicioDaSemana(somarDias(fimMes, 1));
  return (
    <Cartao className="mt-8 p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-titulo text-lg font-semibold capitalize">{formatar.mes(mes)}</h2>
        <div className="flex gap-1">
          <Link href={`/cronograma?semana=${anterior}`} aria-label="Mês anterior" className="grid size-11 place-items-center rounded-controle hover:bg-superficie-2"><ChevronLeft size={18} aria-hidden /></Link>
          <Link href={`/cronograma?semana=${proximo}`} aria-label="Próximo mês" className="grid size-11 place-items-center rounded-controle hover:bg-superficie-2"><ChevronRight size={18} aria-hidden /></Link>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="pb-1 font-mono text-[11px] text-texto-fraco">{NOMES_DIAS[d]}</span>)}
        {semanas.flatMap((s) => Array.from({ length: 7 }, (_, k) => {
          const dia = somarDias(s, k);
          const doDia = itens.filter((i) => i.dia === dia);
          const feitos = doDia.filter((i) => i.feito).length;
          const foraDoMes = dia < mes || dia > fimMes;
          const daSemana = s === semana;
          return (
            <Link
              key={dia}
              href={`/cronograma?semana=${s}`}
              aria-label={`${formatar.longa(dia)}: ${doDia.length} itens`}
              className={`flex h-12 flex-col items-center justify-center gap-1 rounded-controle text-sm tabular-nums transition-colors duration-150 hover:bg-superficie-2 ${
                daSemana ? "bg-superficie-2" : ""
              } ${foraDoMes ? "text-texto-fraco/50" : estuda.has(diaDaSemana(dia)) ? "" : "text-texto-fraco"} ${dia === hojeDia ? "font-semibold text-marca" : ""}`}
            >
              {Number(dia.slice(8))}
              <span className="flex h-1.5 gap-0.5" aria-hidden>
                {doDia.length > 0 && (
                  <span
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${Math.min(24, 4 + doDia.length * 3)}px`,
                      background: feitos === doDia.length ? "var(--sucesso)" : dia < hojeDia ? "var(--aviso)" : "var(--marca)",
                      opacity: foraDoMes ? 0.4 : 1,
                    }}
                  />
                )}
              </span>
            </Link>
          );
        }))}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-texto-fraco">
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-3 rounded-full bg-marca" aria-hidden /> agendado</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-3 rounded-full bg-sucesso" aria-hidden /> feito</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-3 rounded-full bg-aviso" aria-hidden /> pendente</span>
      </p>
    </Cartao>
  );
}
