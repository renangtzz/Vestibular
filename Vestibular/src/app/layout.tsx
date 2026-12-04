import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { RegistrarSW } from "@/components/registrar-sw";

const titulo = Space_Grotesk({ subsets: ["latin"], variable: "--fonte-titulo", weight: ["500", "600", "700"] });
const texto = IBM_Plex_Sans({ subsets: ["latin"], variable: "--fonte-texto", weight: ["400", "500", "600"] });
const mono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--fonte-mono", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Rumo à UFRGS", template: "%s · Rumo à UFRGS" },
  description: "Sistema de estudos para acompanhar Engenharia Civil na UFRGS.",
  applicationName: "Rumo à UFRGS",
  appleWebApp: { capable: true, title: "Rumo UFRGS", statusBarStyle: "black" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0e16" },
    { media: "(prefers-color-scheme: light)", color: "#f4f6fa" },
  ],
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

// Aplica o tema salvo antes da pintura, para não piscar.
const scriptTema = `try{var t=localStorage.getItem('tema');document.documentElement.dataset.theme=t==='claro'?'claro':'escuro'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="escuro" suppressHydrationWarning className={`${titulo.variable} ${texto.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
