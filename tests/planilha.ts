import assert from "node:assert/strict";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
delete process.env.RESEND_API_KEY;

async function main() {
  const ok = (name: string) => console.log(`  ✓ ${name}`);
  const ExcelJS = (await import("exceljs")).default;
  const { getDb, closeDb, schema } = await import("../lib/db");
  const { eq } = await import("drizzle-orm");
  const { createUser } = await import("../domains/users/service");
  const { createMentee } = await import("../domains/mentees/service");
  const { listTemplates } = await import("../domains/templates/service");
  const { createProgram } = await import("../domains/programs/service");
  const O = await import("../domains/offers/service");
  const S = await import("../domains/offers/sheet-service");
  const db = await getDb();
  type Ctx = Parameters<typeof O.listOffers>[0];
  const ctx = (u: { id: string; role: Ctx["role"] }): Ctx => ({ userId: u.id, role: u.role, mentorScope: "assigned" });

  const a = ctx((await createUser(null, { name: "Admin", email: "a@t.invalid", role: "admin", password: "senha-de-teste-1", sendEmail: false })).user);
  const tpl = (await listTemplates(a)).find((t) => t.name.startsWith("Base IDL"))!;
  const mk = async (name: string, email: string) => {
    const m = await createMentee(a, { fullName: name, email, createAccess: true, sendEmail: false });
    const p = await createProgram(a, { menteeId: m.mentee.id, templateId: tpl.id, name: `Programa ${name}` });
    return { p, mentee: ctx(m.grant!.user) };
  };
  const x = await mk("Pessoa X", "x@t.invalid");
  const y = await mk("Pessoa Y", "y@t.invalid");
  const o1 = await O.createOffer(a, x.p.id, { revenueSlug: "workshops", name: "Oficina com um nome bem comprido: etapa/1 [teste]", problem: "Problema A", audience: "Público A", priceNote: "R$ 400", targetStage: 3 });
  const o2 = await O.createOffer(a, x.p.id, { revenueSlug: "digitais", name: "Kit", problem: "Problema B", audience: "Público B", targetStage: 2 });
  await O.createOffer(a, y.p.id, { revenueSlug: "cursos", name: "Curso de Y", problem: "P", audience: "A" });

  const file = await S.exportProgramSheet(x.mentee, x.p.id);
  assert.equal(file.filename, "preenchimento-pessoa-x.xlsx");
  const load = async (buf: Buffer) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf as unknown as ArrayBuffer); return wb; };
  const wb = await load(file.data);
  assert.deepEqual(wb.worksheets.map((w) => w.name).slice(0, 2), ["Como usar", "Resumo"]);
  assert.equal(wb.worksheets.length, 4);
  assert.equal(wb.worksheets[2].getCell("A1").value, o1.name);
  await assert.rejects(S.exportProgramSheet(y.mentee, x.p.id), /Acesso|negado|permiss/i);
  ok("exporta uma aba por oferta; nome de aba saneado; outro mentorado não baixa");

  await assert.rejects(S.importProgramSheet(x.mentee, x.p.id, file.data, false), /nenhuma resposta nova/);
  ok("planilha só com o que veio do cadastro não importa nada");

  const set = (ws: InstanceType<typeof ExcelJS.Workbook>["worksheets"][number], key: string, value: string | number) => {
    for (let r = 5; r <= ws.rowCount; r++) if (ws.getCell(r, 7).value === key) { ws.getCell(r, 5).value = value; return; }
    throw new Error(`chave ausente ${key}`);
  };
  const ws1 = wb.worksheets[2], ws2 = wb.worksheets[3];
  for (const [k, v] of [["publico", "Líderes"], ["solucao", "Oficina prática"], ["proposta_valor", "Clareza"], ["formato", "Oficina"], ["hipotese", "Vender 5 vagas"]]) set(ws1, `ficha-oferta|${k}`, v);
  set(ws1, "plano-aquisicao|canais", "Indicação");
  set(ws2, "ficha-oferta|solucao", "Kit em PDF");
  set(ws2, "item:meta-receita|evidencia", "R$ 5 mil por mês");
  const filled = Buffer.from(await wb.xlsx.writeBuffer());

  const preview = await S.importProgramSheet(x.mentee, x.p.id, filled, false);
  assert.equal(preview.offers, 2);
  assert.deepEqual(preview.problems, []);
  assert.equal((await db.select().from(schema.toolEntries)).length, 0, "conferir não grava");
  ok("conferir: mostra o que vai entrar sem gravar");

  await S.importProgramSheet(x.mentee, x.p.id, filled, true);
  const e1 = await db.select().from(schema.toolEntries).where(eq(schema.toolEntries.offerId, o1.id));
  assert.equal(e1.find((e) => e.toolSlug === "ficha-oferta")?.status, "concluida");
  assert.equal(e1.find((e) => e.toolSlug === "plano-aquisicao")?.status, "rascunho");
  assert.equal(e1.length, 2, "preço só pré-preenchido não vira rascunho");
  const checks = await db.select().from(schema.offerGateChecks);
  assert.ok(checks.every((c) => c.state === "pendente"));
  assert.ok(checks.some((c) => c.offerId === o2.id && c.evidence.startsWith("Planilha de preenchimento:")));
  assert.equal((await O.getOffer(a, o1.id)).offer.stage, 1, "pendente não avança estágio");
  ok("importar: ficha concluída, incompleta vira rascunho, tudo pendente");

  const other = await S.importProgramSheet(a, y.p.id, filled, true);
  assert.equal(other.offers, 0);
  assert.equal(other.problems.length, 2);
  await assert.rejects(S.importProgramSheet(y.mentee, x.p.id, filled, true), /Acesso|negado|permiss/i);
  await assert.rejects(S.importProgramSheet(a, x.p.id, Buffer.from("isto não é excel"), false), /Não consegui ler/);
  ok("planilha de outro programa, acesso indevido e arquivo inválido são recusados");

  await closeDb();
}
main().then(() => console.log("\nOK — planilha de preenchimento passou.")).catch((e) => { console.error(e); process.exit(1); });
