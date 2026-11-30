"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action}>
      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Senha</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {state?.error && <div role="alert" className="msg err">{state.error}</div>}
      <SubmitButton pendingLabel="Entrando…">Entrar</SubmitButton>
      <p style={{ textAlign: "center", margin: "14px 0 0", fontSize: 13 }}>
        <Link href="/esqueci-senha">Esqueci minha senha</Link>
      </p>
    </form>
  );
}
