import Link from "next/link";
import type { Metadata } from "next";
import { MATERIAS, totalAulas, type Nivel } from "@/data/curriculo";
import { Cabecalho, Cartao, corNivel } from "@/components/ui";

export const metadata: Metadata = { title: "Matérias" };

export default function Materias() {
  return (
    <>
      <Cabecalho titulo="Matérias" descricao="Seis matérias, do zero ao nível universitário, em módulos de 10 aulas." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MATERIAS.map((m) => {
          const porNivel = ([1, 2, 3] as Nivel[]).map((n) => m.modulos.filter((x) => x.nivel === n).length);
          return (
            <Link key={m.slug} href={`/materias/${m.slug}`} className="group">
              <Cartao className="h-full transition-colors duration-150 group-hover:border-marca">
                <h2 className="font-titulo text-xl font-semibold group-hover:text-marca">{m.nome}</h2>
                <p className="mt-1 font-mono text-xs tabular-nums text-texto-fraco">
                  {m.modulos.length} módulos · {totalAulas(m)} aulas · peso {m.peso}%
                </p>
                <div className="mt-6 flex h-2 gap-1" aria-label="Módulos por nível">
                  {porNivel.map((qtd, i) => (
                    <span key={i} className="rounded-full" style={{ flex: qtd, background: corNivel((i + 1) as Nivel) }} title={`Nível ${i + 1}: ${qtd} módulos`} />
                  ))}
                </div>
                <ul className="mt-3 flex gap-4 text-xs text-texto-suave">
                  {porNivel.map((qtd, i) => (
                    <li key={i}>N{i + 1}: {qtd}</li>
                  ))}
                </ul>
              </Cartao>
            </Link>
          );
        })}
      </div>
    </>
  );
}
