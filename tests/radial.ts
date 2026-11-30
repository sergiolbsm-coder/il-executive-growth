import assert from "node:assert/strict";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
delete process.env.RESEND_API_KEY;

async function main() {
  const ok = (name: string) => console.log(`  ✓ ${name}`);
  const { getDb, closeDb, schema } = await import("../lib/db");
  const { eq } = await import("drizzle-orm");
  const { createUser } = await import("../domains/users/service");
  const { createMentee } = await import("../domains/mentees/service");
  const { listTemplates } = await import("../domains/templates/service");
  const { createProgram } = await import("../domains/programs/service");
  const O = await import("../domains/offers/service");
  const { recomendarEntrada } = await import("../domains/tools/diagnostico");
  const db = await getDb();
  type Ctx = Parameters<typeof O.listOffers>[0];
  const ctx = (u: { id: string; role: Ctx["role"] }): Ctx => ({ userId: u.id, role: u.role, mentorScope: "assigned" });

  const admin = (await createUser(null, { name: "Admin", email: "a@t.invalid", role: "admin", password: "senha-de-teste-1", sendEmail: false })).user;
  const a = ctx(admin);
  const tpl = (await listTemplates(a)).find((t) => t.name === "Indústria — Radial (9 Receitas)");
  assert.ok(tpl, "template da Radial existe");
  const m = await createMentee(a, { fullName: "Radial (teste)", email: "r@t.invalid", segment: "industria" });
  const prog = await createProgram(a, { menteeId: m.mentee.id, templateId: tpl.id, name: "Programa Radial" });

  // 1) template: receitas, pirâmide, gates e ferramenta de diagnóstico copiados
  const src = await db.select().from(schema.programRevenueSources).where(eq(schema.programRevenueSources.programId, prog.id));
  assert.equal(src.length, 9);
  assert.equal(src.find((s) => s.slug === "autoridade")?.name, "09 · Educação Executiva e Comunitária");
  assert.equal(src.find((s) => s.slug === "conselhos")?.level, 5);
  const lv = await db.select().from(schema.programPyramidLevels).where(eq(schema.programPyramidLevels.programId, prog.id));
  assert.equal(lv.find((l) => l.level === 4)?.name, "Escala e Crescimento");
  assert.ok((await db.select().from(schema.programGates).where(eq(schema.programGates.programId, prog.id))).length > 5);
  assert.ok((await db.select().from(schema.programTools).where(eq(schema.programTools.programId, prog.id))).some((t) => t.toolSlug === "diagnostico-entrada"));
  ok("template Indústria — Radial: 9 receitas, pirâmide, checklist e ferramenta de diagnóstico no programa");

  // 4) encadeamento copiado do template
  assert.deepEqual(src.find((s) => s.slug === "autoridade")?.leadsTo, ["workshops", "cursos"]);
  assert.ok((src.find((s) => s.slug === "conselhos")?.leadsTo.length ?? 0) >= 3);
  ok("encadeamento: cada receita sabe para quais empurra");

  // 2) B2B / B2C
  const o1 = await O.createOffer(a, prog.id, { revenueSlug: "cursos", name: "Mentoria de Carreira", problem: "Estagnação", audience: "Operadores", audienceType: "b2c" });
  assert.equal(o1.audienceType, "b2c");
  assert.equal((await O.updateOffer(a, o1.id, { audienceType: "ambos" })).audienceType, "ambos");
  assert.equal((await O.updateOffer(a, o1.id, { audienceType: null })).audienceType, null);
  await assert.rejects(O.updateOffer(a, o1.id, { audienceType: "xyz" as never }), /Tipo de público inválido/);
  ok("oferta B2B / B2C / ambos: cria, edita, limpa e rejeita valor inválido");

  // 6) critério de validação por receita
  const gates = await db.select().from(schema.programGates).where(eq(schema.programGates.programId, prog.id));
  const manualUpTo = (k: number) => gates.filter((g) => g.stage <= k && g.stage >= 2 && g.kind === "manual" && g.required);
  const o2 = await O.createOffer(a, prog.id, { revenueSlug: "recorrencia", name: "Escola Interna", problem: "Turnover", audience: "Indústrias" });
  for (const g of manualUpTo(6)) await O.checkGate(a, o2.id, g.key, "evidência de teste");
  const sale = (n: number) => O.recordSale(a, o2.id, { clientName: `Cliente ${n}`, valueCents: 100000, soldAt: "2026-11-01", channel: "teste" });
  await sale(1); await sale(2);
  assert.equal((await O.getOffer(a, o2.id)).offer.stage, 6, "com o mínimo do template (2 clientes), valida");
  await db.update(schema.programRevenueSources).set({ validationSales: 3 }).where(eq(schema.programRevenueSources.slug, "recorrencia"));
  assert.equal((await O.getOffer(a, o2.id)).offer.stage, 5, "com mínimo 3 nesta receita, fica em Primeira venda");
  await sale(3);
  assert.equal((await O.getOffer(a, o2.id)).offer.stage, 6, "no 3º cliente valida");
  ok("critério de validação por receita (recorrência exige mais clientes pagantes)");

  // 5) regra de trava do diagnóstico
  const t = (d: Parameters<typeof recomendarEntrada>[0]) => recomendarEntrada(d).map((r) => r.cenario);
  assert.deepEqual(t({ publico: "Indústria / planta (B2B)", processos: 30, indicadores: 80, lideranca: 80, eficiencia: 80 }), ["Caos operacional e alto turnover"]);
  assert.deepEqual(t({ publico: "Indústria / planta (B2B)", processos: 70, indicadores: 40, lideranca: 40, eficiencia: 40 }), ["Fábrica no escuro", "Líderes operadores-sênior", "Margem apertada em planta estruturada"]);
  assert.deepEqual(t({ publico: "Profissional de chão de fábrica (B2C)", processos: 10, empregabilidade: 30 }), ["Profissional operacional estagnado"]);
  assert.deepEqual(t({ publico: "Indústria / planta (B2B)", processos: 55, indicadores: 60, lideranca: 60, eficiencia: 40 }), []);
  ok("regra de trava: planta caótica, fábrica no escuro, líderes, profissional B2C e margem apertada");

  await closeDb();
}
main().then(() => console.log("\nOK — plano da Radial passou.")).catch((e) => { console.error(e); process.exit(1); });
