"use client";

import { useActionState, useState } from "react";
import { criarConta, entrar, type EstadoLogin } from "./acoes";

const campo =
  "h-12 w-full rounded-controle border border-borda bg-superficie-2 px-4 text-base text-texto placeholder:text-texto-fraco focus:border-marca focus:outline-none";

export function FormularioLogin({ voltar }: { voltar?: string }) {
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [estadoEntrar, acaoEntrar, entrando] = useActionState<EstadoLogin, FormData>(entrar, {});
  const [estadoCriar, acaoCriar, criando] = useActionState<EstadoLogin, FormData>(criarConta, {});
  const estado = modo === "entrar" ? estadoEntrar : estadoCriar;
  const ocupado = entrando || criando;

  return (
    <form action={modo === "entrar" ? acaoEntrar : acaoCriar} className="flex flex-col gap-4">
      <input type="hidden" name="voltar" value={voltar ?? "/"} />
      {modo === "criar" && (
        <label className="flex flex-col gap-2 text-sm font-medium">
          Como quer ser chamado
          <input name="nome" autoComplete="given-name" className={campo} placeholder="Renan" />
        </label>
      )}
      <label className="flex flex-col gap-2 text-sm font-medium">
        E-mail
        <input name="email" type="email" required autoComplete="email" className={campo} placeholder="voce@exemplo.com" />
      </label>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Senha
        <input
          name="senha"
          type="password"
          required
          minLength={modo === "criar" ? 8 : undefined}
          autoComplete={modo === "entrar" ? "current-password" : "new-password"}
          className={campo}
        />
      </label>

      {estado.erro && <p role="alert" className="text-sm text-erro">{estado.erro}</p>}
      {estado.aviso && <p role="status" className="text-sm text-sucesso">{estado.aviso}</p>}

      <button
        disabled={ocupado}
        className="mt-2 h-12 rounded-controle bg-marca font-semibold text-marca-texto transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
      >
        {ocupado ? "Aguarde…" : modo === "entrar" ? "Entrar" : "Criar minha conta"}
      </button>

      <button
        type="button"
        onClick={() => setModo(modo === "entrar" ? "criar" : "entrar")}
        className="h-11 text-sm text-texto-suave hover:text-texto"
      >
        {modo === "entrar" ? "Primeiro acesso? Criar a conta" : "Já tenho conta. Entrar"}
      </button>
    </form>
  );
}
