import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { FormularioLogin } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

type Busca = Promise<{ voltar?: string; erro?: string }>;

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const { voltar, erro } = await searchParams;
  return (
    <>
      {erro && <p role="alert" className="mt-4 text-sm text-erro">O link de confirmação expirou ou é inválido. Tente entrar ou peça outro.</p>}
      <div className="mt-8 rounded-cartao border border-borda bg-superficie p-6">
        {supabaseConfigurado ? (
          <FormularioLogin voltar={voltar} />
        ) : (
          <p className="text-sm text-aviso">O banco ainda não está configurado. Preencha o .env.local (veja o README).</p>
        )}
      </div>
    </>
  );
}

export default function Login({ searchParams }: { searchParams: Busca }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="mt-10 font-titulo text-3xl font-semibold tracking-tight">Bora estudar.</h1>
        <p className="mt-2 text-texto-suave">Entre para continuar de onde parou.</p>
        <Suspense fallback={<div className="mt-8 h-72 animate-pulse rounded-cartao bg-superficie" />}>
          <Conteudo searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
