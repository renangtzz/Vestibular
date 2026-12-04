import { BarraInferior, BarraLateral } from "@/components/navegacao";
import { Logo } from "@/components/logo";
import { supabaseConfigurado } from "@/lib/supabase/config";

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <BarraLateral />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center border-b border-borda bg-superficie/80 px-4 py-3 backdrop-blur md:hidden">
          <Logo />
        </header>
        {!supabaseConfigurado && (
          <p role="status" className="border-b border-borda bg-superficie-2 px-4 py-2 text-sm text-aviso">
            Modo de visualização: o banco não está configurado, então nada é salvo. Veja o README.
          </p>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 sm:px-8 md:pb-12">{children}</main>
      </div>
      <BarraInferior />
    </div>
  );
}
