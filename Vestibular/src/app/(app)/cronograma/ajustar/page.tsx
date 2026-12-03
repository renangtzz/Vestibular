import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { createClient, getUsuario } from "@/lib/supabase/server";
import { aulasConcluidas, planoAtivo } from "@/lib/cronograma/dados";
import { hoje } from "@/lib/cronograma/datas";
import { Assistente } from "@/components/cronograma/assistente";
import { Cabecalho } from "@/components/ui";

export const metadata: Metadata = { title: "Ajustar cronograma" };

export default function Ajustar() {
  return (
    <>
      <Link href="/cronograma" className="mb-4 inline-flex h-11 items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ChevronLeft size={16} aria-hidden /> Cronograma
      </Link>
      <Cabecalho titulo="Ajustar cronograma" descricao="Mude dias, horas, data-alvo ou prioridades. O plano é refeito a partir de hoje." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-cartao bg-superficie" />}>
        <Formulario />
      </Suspense>
    </>
  );
}

async function Formulario() {
  await connection();
  if (!(await getUsuario())) redirect("/cronograma");
  const supabase = await createClient();
  const [plano, concluidas] = await Promise.all([planoAtivo(supabase), aulasConcluidas(supabase)]);
  if (!plano) redirect("/cronograma");
  const hojeDia = hoje();
  const inicial = { ...plano.config, inicio: plano.config.inicio > hojeDia ? plano.config.inicio : hojeDia };
  return <Assistente inicial={inicial} concluidas={[...concluidas]} hoje={hojeDia} editando podeSalvar />;
}
