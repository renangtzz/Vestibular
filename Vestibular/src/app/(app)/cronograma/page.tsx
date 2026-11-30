import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { Cabecalho, EmBreve } from "@/components/ui";

export const metadata: Metadata = { title: "Cronograma" };

export default function Cronograma() {
  return (
    <>
      <Cabecalho titulo="Cronograma" descricao="Seu plano de estudos, dia a dia, com revisões automáticas." />
      <EmBreve
        etapa={6}
        titulo="O gerador de cronograma está a caminho"
        texto="Você informa os dias da semana, as horas por dia e a data de início das aulas. O sistema distribui as aulas, intercala as matérias e agenda revisões 1, 7 e 30 dias depois de cada aula."
        icone={<CalendarDays size={26} strokeWidth={1.75} aria-hidden />}
      />
    </>
  );
}
