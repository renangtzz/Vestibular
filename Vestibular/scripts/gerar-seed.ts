/**
 * Gera supabase/migrations/0002_seed_curriculo.sql a partir de src/data/curriculo.ts.
 * Uso: npm run gerar-seed
 * Rode de novo sempre que o currículo mudar (etapa 2 acrescenta as aulas).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { MATERIAS, AULAS_POR_MODULO } from "../src/data/curriculo";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const linhas: string[] = [
  "-- GERADO por scripts/gerar-seed.ts. Não edite à mão: edite src/data/curriculo.ts.",
  "begin;",
];

linhas.push(
  "insert into public.subjects (slug, name, ord, weight, level_names) values",
  MATERIAS.map(
    (m, i) => `  (${q(m.slug)}, ${q(m.nome)}, ${i + 1}, ${m.peso}, array[${m.niveis.map(q).join(", ")}])`,
  ).join(",\n"),
  "on conflict (slug) do update set name = excluded.name, ord = excluded.ord, weight = excluded.weight, level_names = excluded.level_names;",
  "",
  "insert into public.modules (id, subject_slug, number, title, level)",
  "select s || '-m' || lpad(n::text, 2, '0'), s, n, t, l from (values",
  MATERIAS.flatMap((m) =>
    m.modulos.map((mod) => `  (${q(m.slug)}, ${mod.numero}, ${q(mod.titulo)}, ${mod.nivel})`),
  ).join(",\n"),
  ") as v(s, n, t, l)",
  "on conflict (id) do update set title = excluded.title, level = excluded.level, number = excluded.number;",
);

const aulas = MATERIAS.flatMap((m) =>
  m.modulos.flatMap((mod) =>
    (mod.aulas ?? []).map(
      (a) =>
        `  (${q(m.slug)}, ${mod.numero}, ${a.numero}, ${(mod.numero - 1) * AULAS_POR_MODULO + a.numero}, ${q(a.titulo)}, ${q(a.tipo)})`,
    ),
  ),
);
if (aulas.length > 0) {
  linhas.push(
    "",
    "insert into public.lessons (id, module_id, number, global_number, title, kind, content_path)",
    "select s || '-m' || lpad(m::text, 2, '0') || '-a' || lpad(a::text, 2, '0'),",
    "       s || '-m' || lpad(m::text, 2, '0'), a, g, t, k::public.tipo_aula,",
    "       'content/' || s || '/m' || lpad(m::text, 2, '0') || '/a' || lpad(a::text, 2, '0') || '.mdx'",
    "from (values",
    aulas.join(",\n"),
    ") as v(s, m, a, g, t, k)",
    "on conflict (id) do update set title = excluded.title, kind = excluded.kind, global_number = excluded.global_number, content_path = excluded.content_path;",
  );
}
linhas.push("commit;", "");

const destino = join(__dirname, "..", "supabase", "migrations", "0002_seed_curriculo.sql");
writeFileSync(destino, linhas.join("\n"));
console.log(`Gerado ${destino}`);
