/**
 * Datas do cronograma como texto "AAAA-MM-DD" (sem hora nem fuso), que é
 * como o Postgres devolve colunas `date`. As contas usam UTC só para não
 * sofrer com horário de verão.
 */
export type Dia = string;

export const FUSO = "America/Sao_Paulo";

const MS_DIA = 86_400_000;

export function paraData(d: Dia): Date {
  return new Date(`${d}T00:00:00Z`);
}

export function deData(d: Date): Dia {
  return d.toISOString().slice(0, 10);
}

export function somarDias(d: Dia, n: number): Dia {
  return deData(new Date(paraData(d).getTime() + n * MS_DIA));
}

export function diferencaDias(a: Dia, b: Dia): number {
  return Math.round((paraData(b).getTime() - paraData(a).getTime()) / MS_DIA);
}

/** 0 = domingo … 6 = sábado. */
export function diaDaSemana(d: Dia): number {
  return paraData(d).getUTCDay();
}

/** Segunda-feira da semana de `d`. */
export function inicioDaSemana(d: Dia): Dia {
  return somarDias(d, -((diaDaSemana(d) + 6) % 7));
}

export function inicioDoMes(d: Dia): Dia {
  return `${d.slice(0, 7)}-01`;
}

/** Data de hoje no fuso de Porto Alegre. */
export function hoje(agora: Date = new Date()): Dia {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

/** Converte um timestamp (ISO) para o dia no fuso de Porto Alegre. */
export function diaDoInstante(iso: string): Dia {
  return hoje(new Date(iso));
}

export function valido(d: unknown): d is Dia {
  return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(paraData(d).getTime()) && deData(paraData(d)) === d;
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: "UTC" });
const F_CURTA = fmt({ day: "numeric", month: "short" });
const F_LONGA = fmt({ weekday: "long", day: "numeric", month: "long" });
const F_COMPLETA = fmt({ day: "numeric", month: "long", year: "numeric" });
const F_SEMANA = fmt({ weekday: "short" });
const F_MES = fmt({ month: "long", year: "numeric" });

export const formatar = {
  curta: (d: Dia) => F_CURTA.format(paraData(d)).replace(".", ""),
  longa: (d: Dia) => F_LONGA.format(paraData(d)),
  completa: (d: Dia) => F_COMPLETA.format(paraData(d)),
  semana: (d: Dia) => F_SEMANA.format(paraData(d)).replace(".", ""),
  mes: (d: Dia) => F_MES.format(paraData(d)),
};

export const NOMES_DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

export function horas(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
