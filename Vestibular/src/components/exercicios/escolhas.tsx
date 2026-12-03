"use client";

/** Grupo de botões de escolha (um ou vários), com alvo de toque de 44 px. */
export function Escolhas<T extends string | number>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  multiplo = false,
}: {
  rotulo: string;
  opcoes: { valor: T; rotulo: string; dica?: string }[];
  valor: T[];
  aoMudar: (v: T[]) => void;
  multiplo?: boolean;
}) {
  function alternar(v: T) {
    if (!multiplo) return aoMudar([v]);
    aoMudar(valor.includes(v) ? valor.filter((x) => x !== v) : [...valor, v]);
  }
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-texto-suave">{rotulo}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const on = valor.includes(o.valor);
          return (
            <button
              key={String(o.valor)}
              type="button"
              role={multiplo ? "checkbox" : "radio"}
              aria-checked={on}
              title={o.dica}
              onClick={() => alternar(o.valor)}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors duration-150 ${
                on ? "border-marca bg-marca/15 text-texto" : "border-borda text-texto-suave hover:border-marca hover:text-texto"
              }`}
            >
              {o.rotulo}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
