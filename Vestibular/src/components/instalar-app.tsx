"use client";

import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** Cartão de Ajustes: botão "Instalar" (Android/Chrome/Edge) ou instruções (iPhone/iPad). */
export function InstalarApp() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [estado, setEstado] = useState<"carregando" | "instalado" | "ios" | "outro">("carregando");

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende do navegador, só existe no cliente
    setEstado(standalone ? "instalado" : ios ? "ios" : "outro");
    const aoOferecer = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar); };
    const aoInstalar = () => { setEstado("instalado"); setEvento(null); };
    window.addEventListener("beforeinstallprompt", aoOferecer);
    window.addEventListener("appinstalled", aoInstalar);
    return () => { window.removeEventListener("beforeinstallprompt", aoOferecer); window.removeEventListener("appinstalled", aoInstalar); };
  }, []);

  async function instalar() {
    if (!evento) return;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    if (outcome === "accepted") setEstado("instalado");
    setEvento(null);
  }

  return (
    <div className="mt-4 text-sm text-texto-suave" aria-live="polite">
      {estado === "instalado" ? (
        <p className="text-sucesso">O app já está instalado neste aparelho.</p>
      ) : estado === "ios" ? (
        <p>
          No iPhone ou iPad, abra no Safari, toque em <Share size={14} className="inline align-[-2px]" aria-label="Compartilhar" /> Compartilhar e depois em <strong className="text-texto">Adicionar à Tela de Início</strong>.
        </p>
      ) : evento ? (
        <button type="button" onClick={instalar} className="inline-flex h-11 items-center gap-2 rounded-controle bg-marca px-4 font-medium text-marca-texto">
          <Download size={16} aria-hidden /> Instalar o app
        </button>
      ) : estado === "outro" ? (
        <p>No Chrome ou Edge, use o menu do navegador e escolha <strong className="text-texto">Instalar app</strong> (ou &ldquo;Adicionar à tela inicial&rdquo; no Android).</p>
      ) : null}
    </div>
  );
}
