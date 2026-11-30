import "server-only";
import { createClient, getUsuario } from "@/lib/supabase/server";

export type StatusAula = "nao_iniciada" | "em_andamento" | "concluida";
export interface ProgressoAula {
  status: StatusAula;
  segundos: number;
}

/**
 * Progresso do usuário nas aulas cujo id começa com `prefixo`
 * (ex.: "matematica-" para a matéria, "matematica-m03-" para o módulo).
 * Mapa vazio se não houver login ou banco configurado.
 */
export async function progressoDe(prefixo: string): Promise<Map<string, ProgressoAula>> {
  const mapa = new Map<string, ProgressoAula>();
  const usuario = await getUsuario();
  if (!usuario) return mapa;
  const supabase = await createClient();
  const { data } = await supabase
    .from("lesson_progress")
    .select("lesson_id, status, seconds_studied")
    .like("lesson_id", `${prefixo}%`);
  for (const l of data ?? []) {
    mapa.set(l.lesson_id as string, { status: l.status as StatusAula, segundos: (l.seconds_studied as number) ?? 0 });
  }
  return mapa;
}

export function contarConcluidas(mapa: Map<string, ProgressoAula>, ids: string[]) {
  return ids.filter((id) => mapa.get(id)?.status === "concluida").length;
}
