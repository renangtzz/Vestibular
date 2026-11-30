import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { MATERIAS } from "@/data/curriculo";
import { getUsuario } from "@/lib/supabase/server";
import { sair } from "@/app/login/acoes";
import { SeletorTema } from "@/components/tema";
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
          <h2 className="font-titulo text-lg font-semibold">Pesos no preparo geral</h2>
          <p className="mt-1 text-sm text-texto-suave">Pensados para acompanhar Engenharia Civil. Poderão ser ajustados na etapa do painel de preparo.</p>
          <table className="mt-4 w-full text-sm">
            <tbody className="divide-y divide-borda">
              {MATERIAS.map((m) => (
                <tr key={m.slug}>
                  <td className="py-2">{m.nome}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{m.peso}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>

        <Suspense fallback={<div className="h-28 animate-pulse rounded-cartao bg-superficie" />}>
          <Conta />
        </Suspense>
      </div>
    </>
  );
}
