"use client";

import { useActionState } from "react";
import { entrar, type EstadoLogin } from "../actions";

export default function LoginForm({ erroInicial }: { erroInicial?: string }) {
  const [estado, acao, pendente] = useActionState<EstadoLogin, FormData>(entrar, {
    erro: erroInicial,
  });

  return (
    <form action={acao} className="ctl-form-login" noValidate>
      {estado.erro && (
        <div className="ctl-alert ctl-alert-erro" role="alert">
          {estado.erro}
        </div>
      )}
      <label className="ctl-field">
        <span className="ctl-label">E-mail</span>
        <input
          className="ctl-input"
          type="email"
          name="email"
          autoComplete="username"
          required
          defaultValue={estado.email ?? ""}
        />
      </label>
      <label className="ctl-field">
        <span className="ctl-label">Senha</span>
        <input
          className="ctl-input"
          type="password"
          name="senha"
          autoComplete="current-password"
          required
        />
      </label>
      <button type="submit" className="ctl-btn ctl-btn-primary ctl-btn-block" disabled={pendente}>
        {pendente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
