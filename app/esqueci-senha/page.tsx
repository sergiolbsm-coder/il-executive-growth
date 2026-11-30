import Link from "next/link";
import { ForgotForm } from "./form";

export default function ForgotPage() {
  return (
    <main className="login">
      <div className="card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-crop.png" alt="Instituto da Liderança" />
        <h1 style={{ textAlign: "center", fontSize: 26 }}>Esqueci minha senha</h1>
        <p className="sub" style={{ textAlign: "center" }}>Informe o e-mail do seu acesso. Se ele existir, enviaremos uma senha provisória.</p>
        <ForgotForm />
        <p style={{ textAlign: "center", margin: "14px 0 0", fontSize: 13 }}><Link href="/login">← Voltar ao login</Link></p>
      </div>
    </main>
  );
}
