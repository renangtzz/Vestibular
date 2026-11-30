export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Sem as variáveis, o site roda em modo de visualização (sem login nem banco). */
export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_KEY);
