/**
 * Blocos que as aulas usam dentro do MDX (disponíveis sem import, ver
 * src/mdx-components.tsx). Componentes interativos (gráficos, simulações,
 * mapas, moléculas, fórmulas) entram na etapa 3 em src/components/interativos/.
 */
import { AlertTriangle, Building2, Lightbulb, ListOrdered } from "lucide-react";

type Filhos = { children: React.ReactNode };

const ESTILO_DESTAQUE = {
  conceito: { icone: Lightbulb, cor: "var(--marca)", rotulo: "Conceito" },
  atencao: { icone: AlertTriangle, cor: "var(--aviso)", rotulo: "Atenção" },
  engenharia: { icone: Building2, cor: "var(--nivel-1)", rotulo: "Na Engenharia Civil" },
} as const;

/** Caixa de destaque. tipo: conceito (padrão), atencao ou engenharia. */
export function Destaque({ tipo = "conceito", titulo, children }: Filhos & { tipo?: keyof typeof ESTILO_DESTAQUE; titulo?: string }) {
  const e = ESTILO_DESTAQUE[tipo];
  const Icone = e.icone;
  return (
    <aside className="my-6 rounded-cartao border border-borda bg-superficie-2/60 p-4" style={{ borderLeft: `3px solid ${e.cor}` }}>
      <p className="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-wider" style={{ color: e.cor }}>
        <Icone size={14} aria-hidden /> {titulo ?? e.rotulo}
      </p>
      <div className="aula-bloco">{children}</div>
    </aside>
  );
}

/** Exemplo resolvido: enunciado no título, solução passo a passo no corpo. */
export function Exemplo({ titulo, children }: Filhos & { titulo: string }) {
  return (
    <section className="my-6 rounded-cartao border border-borda bg-superficie p-4 sm:p-5">
      <p className="mb-1 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-texto-fraco">
        <ListOrdered size={14} aria-hidden /> Exemplo resolvido
      </p>
      <p className="mb-3 font-medium">{titulo}</p>
      <div className="aula-bloco border-t border-borda pt-3">{children}</div>
    </section>
  );
}

/**
 * Imagem com legenda e crédito. Use só imagens de uso livre (ex.: Wikimedia
 * Commons) com crédito, ou arquivos próprios em public/aulas/<materia>/.
 */
export function Figura({ src, alt, legenda, credito }: { src: string; alt: string; legenda?: string; credito?: string }) {
  return (
    <figure className="my-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- imagens externas de bancos livres, tamanhos variados */}
      <img src={src} alt={alt} loading="lazy" className="w-full rounded-cartao border border-borda bg-superficie-2" />
      {(legenda || credito) && (
        <figcaption className="mt-2 text-sm text-texto-suave">
          {legenda}
          {credito && <span className="block font-mono text-xs text-texto-fraco">Crédito: {credito}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/** Resumo final da aula (lista de pontos-chave). */
export function Resumo({ children }: Filhos) {
  return (
    <section className="my-8 rounded-cartao border border-borda bg-superficie p-5">
      <h2 className="!mt-0 font-titulo text-xl font-semibold">Resumo</h2>
      <div className="aula-bloco mt-3">{children}</div>
    </section>
  );
}
