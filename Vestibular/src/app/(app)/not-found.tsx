import Link from "next/link";
export default function NaoEncontrado() {
  return (
    <div className="py-20">
      <h1 className="font-titulo text-3xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-texto-suave">Esse endereço não existe. Volte ao painel para continuar estudando.</p>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-controle bg-marca px-5 font-semibold text-marca-texto">Ir para o painel</Link>
    </div>
  );
}
