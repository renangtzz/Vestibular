import type { MetadataRoute } from "next";

/** Manifesto do app instalável (PWA). Ícones gerados a partir de public/icon.svg. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Rumo à UFRGS",
    short_name: "Rumo UFRGS",
    description: "Sistema de estudos para acompanhar Engenharia Civil na UFRGS",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0a0e16",
    theme_color: "#0a0e16",
    lang: "pt-BR",
    dir: "ltr",
    categories: ["education"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/icone-mascaravel-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Matérias", url: "/materias", icons: [{ src: "/icones/icone-192.png", sizes: "192x192" }] },
      { name: "Exercícios", url: "/exercicios", icons: [{ src: "/icones/icone-192.png", sizes: "192x192" }] },
      { name: "Cronograma", url: "/cronograma", icons: [{ src: "/icones/icone-192.png", sizes: "192x192" }] },
    ],
  };
}
