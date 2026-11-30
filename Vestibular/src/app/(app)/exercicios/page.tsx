import type { Metadata } from "next";
import { ListChecks } from "lucide-react";
import { Cabecalho, EmBreve } from "@/components/ui";

export const metadata: Metadata = { title: "Exercícios" };

export default function Exercicios() {
  return (
    <>
      <Cabecalho titulo="Exercícios" descricao="Listas de múltipla escolha por matéria, aula, assunto e dificuldade." />
      <EmBreve
        etapa={4}
        titulo="O motor de exercícios está a caminho"
        texto="Você vai escolher matéria, assunto e dificuldade (fácil, médio ou difícil). Cada tentativa sorteia questões novas, evita as que você viu há pouco e mostra a explicação de cada resposta."
        icone={<ListChecks size={26} strokeWidth={1.75} aria-hidden />}
      />
    </>
  );
}
