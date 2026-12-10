import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/app/dashboard");
  return (
    <>
    <style>{`
      @media (max-width: 768px) { .idl-left-col { display: none !important; } .idl-right-col { width: 100% !important; height: 100vh; } }
      .idl-input:focus { outline: 2px solid #A78BFA !important; outline-offset: 1px; }
      .idl-btn:hover { opacity: .9; transform: translateY(-1px); transition: all .15s; }
      a { transition: color .15s; }
    `}</style>
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "'Inter', sans-serif" }}>

      {/* Coluna esquerda — marketing */}
      <div className="idl-left-col" style={{
        flex: 1, background: "linear-gradient(160deg,#1A0A3B 0%,#2D0A5F 40%,#0F172A 100%)",
        color: "#fff", padding: "40px 56px", display: "flex", flexDirection: "column",
        justifyContent: "flex-start", position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none",
          background: "radial-gradient(ellipse 60% 40% at 70% 10%,rgba(94,56,255,.28) 0%,transparent 60%), radial-gradient(ellipse 50% 50% at 20% 85%,rgba(192,38,211,.22) 0%,transparent 60%)" }} />

        <div style={{ position: "relative", maxWidth: "520px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 7, marginBottom: 18,
            background: "rgba(94,56,255,.3)", border: "1px solid rgba(94,56,255,.5)",
            borderRadius: 100, padding: "4px 14px", fontSize: 11, fontWeight: 600, color: "#A78BFA" }}>
            🚀 Mentoria e lançamento de ofertas de alto impacto
          </div>

          <h1 style={{ fontSize: "clamp(26px,3.2vw,38px)", fontWeight: 800, lineHeight: 1.15, letterSpacing: "-.02em", marginBottom: 14, color: "#fff", fontFamily: "'Inter',sans-serif" }}>
            Acelere seu<br />
            <span style={{ background: "linear-gradient(90deg,#A78BFA,#F0ABFC)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              crescimento executivo
            </span>
          </h1>
          <p style={{ fontSize: 15, color: "rgba(255,255,255,.65)", lineHeight: 1.65, marginBottom: 44 }}>
            Plataforma de acompanhamento de mentoria e lançamento de ofertas do Instituto da Liderança — do diagnóstico ao resultado.
          </p>

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 44 }}>
            {[
              { v: "9", l: "Receitas de Escala" },
              { v: "7", l: "Estágios de lançamento" },
              { v: "360°", l: "Visão do negócio" },
              { v: "1:1", l: "Mentoria individual" },
            ].map(s => (
              <div key={s.l} style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, padding: "14px 10px", textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, background: "linear-gradient(135deg,#A78BFA,#F0ABFC)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{s.v}</div>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,.45)", marginTop: 2, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".07em" }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Features */}
          <div style={{ marginBottom: 44 }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "rgba(255,255,255,.35)", marginBottom: 16 }}>O que você encontra aqui</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { icon: "📈", t: "9 Receitas de Escala", d: "Método exclusivo IDL para crescimento" },
                { icon: "🗓️", t: "7 Estágios", d: "Pipeline de lançamento passo a passo" },
                { icon: "🧠", t: "Diagnóstico 360°", d: "Mapeamento completo do seu negócio" },
                { icon: "💬", t: "Mentoria 1:1", d: "Sessões individuais com especialistas" },
                { icon: "📊", t: "Dashboard ao vivo", d: "Métricas e metas em tempo real" },
                { icon: "🔑", t: "Acesso por convite", d: "Rede exclusiva de executivos IDL" },
              ].map(f => (
                <div key={f.t} style={{ display: "flex", gap: 11, alignItems: "flex-start",
                  background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)",
                  borderRadius: 12, padding: 13 }}>
                  <div style={{ flexShrink: 0, width: 34, height: 34, borderRadius: 9, fontSize: 18,
                    background: "linear-gradient(135deg,rgba(94,56,255,.4),rgba(192,38,211,.4))",
                    display: "flex", alignItems: "center", justifyContent: "center" }}>{f.icon}</div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 2 }}>{f.t}</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,.5)", lineHeight: 1.4 }}>{f.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Checklist */}
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {[
              "Método das 9 Receitas para escalar resultados",
              "Acompanhamento dos 7 estágios de lançamento",
              "Sessões de mentoria individualizadas",
              "Relatórios de progresso e métricas de impacto",
              "Conexão com a comunidade de executivos IDL",
            ].map(b => (
              <div key={b} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13, color: "rgba(255,255,255,.72)" }}>
                <span style={{ color: "#00D0C9", flexShrink: 0 }}>✓</span> {b}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Coluna direita — formulário */}
      <div className="idl-right-col" style={{
        width: 420, flexShrink: 0, background: "#F8F7FF",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        padding: "48px 40px", position: "sticky", top: 0, height: "100vh", overflowY: "auto",
      }}>
        <div style={{ width: "100%", maxWidth: 340 }}>
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-crop.png" alt="Instituto da Liderança" style={{ height: 96, objectFit: "contain", display: "inline-block", marginBottom: 8 }} />
          </div>
          <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E5E0FF", boxShadow: "0 4px 24px rgba(94,56,255,.08)", padding: 28 }}>
            <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 4, color: "#2D1B8A" }}>Entrar na plataforma</h2>
            <p style={{ fontSize: 13, color: "#8B7FC4", marginBottom: 22 }}>Acesse sua conta para continuar</p>
            <LoginForm />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 7, marginTop: 20 }}>
            {[
              { icon: "🛡️", t: "Acesso exclusivo a membros do programa" },
              { icon: "🔒", t: "Dados protegidos e confidenciais" },
              { icon: "✅", t: "Perfis verificados pelo Instituto" },
            ].map(s => (
              <div key={s.t} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "#8B7FC4" }}>
                <span>{s.icon}</span> {s.t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
