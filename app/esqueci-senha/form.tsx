"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui";
import { forgotPasswordAction } from "../actions";

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action}>
      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      {state?.error && <div className="msg err">{state.error}</div>}
      {state?.ok && <div className="msg ok">{state.ok}</div>}
      <SubmitButton pendingLabel="Enviando…">Enviar senha provisória</SubmitButton>
    </form>
  );
}
