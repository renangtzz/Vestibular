"use server";

import { refresh } from "next/cache";
import { getAulaPorId } from "@/data/curriculo";
import { createClient, getUsuario } from "@/lib/supabase/server";

type Resultado = { ok: true } | { ok: false; erro: string };

/** Marca ou desmarca a aula como concluída. */
export async function marcarAula(id: string, concluida: boolean): Promise<Resultado> {
  if (!getAulaPorId(id)) return { ok: false, erro: "Aula inexistente." };
  if (!(await getUsuario())) return { ok: false, erro: "Entre na sua conta para salvar o progresso." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("marcar_aula", { p_lesson: id, p_concluida: concluida });
  if (error) return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  refresh();
  return { ok: true };
}

/** Registra a visita e soma tempo de estudo (chamado pela página da aula). */
export async function registrarEstudo(id: string, segundos: number): Promise<void> {
  if (!getAulaPorId(id)) return;
  if (!(await getUsuario())) return;
  const supabase = await createClient();
  await supabase.rpc("registrar_estudo", { p_lesson: id, p_segundos: Math.max(0, Math.min(300, Math.round(segundos))) });
}
