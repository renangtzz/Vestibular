import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { PESOS_PADRAO } from "@/lib/preparo/calculo";
import { pesosSalvos } from "@/lib/preparo/dados";
import { FormularioPesos } from "@/components/preparo/pesos";
import { getUsuario } from "@/lib/supabase/server";
import { sair } from "@/app/login/acoes";
import { SeletorTema } from "@/components/tema";
import { InstalarApp } from "@/components/instalar-app";
import { Cabecalho, Cartao } from "@/components/ui";

export const metadata: Metadata = { title: "Ajustes" };

async function Conta() {
  const usuario = await getUsuario();
  if (!usuario) return null;
  return (
    <Cartao className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-titulo text-lg font-semibold">Conta</h2>
        <p className="mt-1 text-sm text-texto-suave">{usuario.email}</p>
      </div>
      <form action={sair}>
        <button className="inline-flex h-11 items-center gap-2 rounded-controle border border-borda px-4 text-sm font-medium hover:border-erro hover:text-erro">
          <LogOut size={16} aria-hidden /> Sair
        </button>
      </form>
    </Cartao>
  );
}

async function Pesos() {
  const usuario = await getUsuario();
  const salvos = await pesosSalvos();
  const inicial = { ...PESOS_PADRAO };
  if (salvos) for (const k of Object.keys(inicial)) inicial[k] = Number(salvos[k] ?? PESOS_PADRAO[k]);
  return <FormularioPesos inicial={inicial} podeSalvar={!!usuario} />;
}

export default function Configuracoes() {
  return (
    <>
      <Cabecalho titulo="Ajustes" />
      <div className="flex max-w-2xl flex-col gap-6">
        <Cartao>
          <h2 className="font-titulo text-lg font-semibold">Aparência</h2>
          <p className="mt-1 text-sm text-texto-suave">O tema fica salvo neste aparelho.</p>
          <div className="mt-4"><SeletorTema /></div>
        </Cartao>

        <Cartao>
          <h2 className="font-titulo text-lg font-semibold">App no celular e no computador</h2>
          <p className="mt-1 text-sm text-texto-suave">Instalado, o site abre em tela cheia, com ícone próprio, e as aulas já abertas funcionam sem internet.</p>
          <InstalarApp />
        </Cartao>

        <Cartao>
          <h2 className="font-titulo text-lg font-semibold">Pesos no preparo geral</h2>
          <p className="mt-1 text-sm text-texto-suave">
            Quanto cada matéria conta no % geral do painel. O padrão foi pensado para acompanhar Engenharia Civil:
            Matemática e Física pesam mais.
          </p>
          <Suspense fallback={<FormularioPesos inicial={PESOS_PADRAO} podeSalvar={false} />}>
            <Pesos />
          </Suspense>
        </Cartao>

        <Suspense fallback={<div className="h-28 animate-pulse rounded-cartao bg-superficie" />}>
          <Conta />
        </Suspense>
      </div>
    </>
  );
}
