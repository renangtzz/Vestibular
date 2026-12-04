import "server-only";
import { createClient, getUsuario } from "@/lib/supabase/server";
import { calcularPreparo, DADOS_VAZIOS, type DadosPreparo, type Preparo } from "./calculo";

/** Semanas no gráfico de evolução. */
export const SEMANAS_EVOLUCAO = 12;

/**
 * Lê o domínio das aulas, a evolução e os assuntos (função SQL
 * painel_preparo) e calcula o % de preparo. Sem login, devolve tudo zerado.
 */
export async function carregarPreparo(): Promise<Preparo & { logado: boolean; erro: boolean }> {
  const usuario = await getUsuario();
  if (!usuario) return { ...calcularPreparo(DADOS_VAZIOS), logado: false, erro: false };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("painel_preparo", { p_semanas: SEMANAS_EVOLUCAO });
  if (error || !data) return { ...calcularPreparo(DADOS_VAZIOS), logado: true, erro: true };
  const d = data as Partial<DadosPreparo>;
  return {
    ...calcularPreparo({
      aulas: (d.aulas ?? []).map((a) => ({ ...a, dominio: Number(a.dominio), acerto: a.acerto === null ? null : Number(a.acerto), fator: Number(a.fator) })),
      semanas: (d.semanas ?? []).map((s) => ({
        ...s,
        materias: Object.fromEntries(Object.entries(s.materias ?? {}).map(([k, v]) => [k, Number(v)])),
      })),
      assuntos: d.assuntos ?? [],
      pesos: d.pesos ?? null,
    }),
    logado: true,
    erro: false,
  };
}

/** Só os pesos (para a tela de Ajustes). */
export async function pesosSalvos(): Promise<Record<string, number> | null> {
  const usuario = await getUsuario();
  if (!usuario) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("subject_weights").eq("user_id", usuario.id).maybeSingle();
  return (data?.subject_weights as Record<string, number> | null) ?? null;
}
