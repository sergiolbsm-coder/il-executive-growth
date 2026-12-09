import { audit } from "@/lib/audit";
import { type AuthContext, ForbiddenError } from "@/lib/authorization";
import { ValidationError } from "@/lib/errors";
import { getProgram } from "@/domains/programs/service";
import { importOfferAnswers, pendingFor } from "./answers";
import { listOffers } from "./service";
import { type SheetOffer, buildWorkbook, parseWorkbook, prefill } from "./sheet";
import { todayBR } from "./stage";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Planilha com tudo que falta nas ofertas ativas do programa (o acesso é checado por getProgram/listOffers). */
export async function exportProgramSheet(actor: AuthContext, programId: string) {
  const { program, mentee } = await getProgram(actor, programId);
  const offers = (await listOffers(actor, programId)).filter((o) => o.status === "ativa");
  const rows: SheetOffer[] = [];
  for (const o of offers) {
    const p = await pendingFor(actor, o.id);
    if (!p.tools.length && !p.items.length) continue;
    rows.push({
      name: o.name, revenueSlug: o.revenueSlug, sourceName: p.sourceName, stage: o.stage, targetStage: o.targetStage, dueDate: o.dueDate,
      priceNote: o.priceNote, problem: o.problem, audience: o.audience,
      tools: p.tools.map((t) => ({ slug: t.slug, name: t.name, fields: t.fields, data: t.entryData, gateKeys: t.gateKeys, stage: t.stage })),
      items: p.items,
    });
  }
  if (!rows.length) throw new ValidationError("Não há nada pendente nas ofertas ativas deste programa.");
  const slug = norm(mentee.fullName).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "programa";
  return { filename: `preenchimento-${slug}.xlsx`, data: await buildWorkbook({ menteeName: mentee.fullName, date: todayBR(), offers: rows }), programName: program.name };
}

/** Importa a planilha preenchida. Com apply=false só confere. Cada oferta é independente: o erro de uma não barra as outras. */
export async function importProgramSheet(actor: AuthContext, programId: string, file: Buffer | ArrayBuffer, apply: boolean) {
  await getProgram(actor, programId);
  const sheets = await parseWorkbook(file);
  const offers = await listOffers(actor, programId);
  const report: string[] = [];
  const problems: string[] = [];
  let done = 0;
  for (const s of sheets) {
    const offer = offers.find((o) => norm(o.name) === norm(s.offerName));
    if (!offer) { problems.push(`${s.offerName}: não existe neste programa (confira se a planilha é deste mentorado).`); continue; }
    // Bloco que só tem o que a planilha já trazia do cadastro não é resposta nova.
    const tools = Object.fromEntries(Object.entries(s.tools).filter(([slug, fields]) => Object.entries(fields).some(([k, v]) => norm(prefill(offer, slug, k) ?? "") !== norm(v))));
    if (!Object.keys(tools).length && !Object.keys(s.items).length) continue;
    try {
      const r = await importOfferAnswers(actor, offer.id, JSON.stringify({ versao: 1, oferta: offer.name, ferramentas: tools, itens: s.items }), apply, "Planilha de preenchimento");
      done++;
      report.push(`${offer.name}: ${r.tools} ferramenta(s) e ${r.items} item(ns)`, ...r.report.map((l) => `   ${l}`));
    } catch (e) {
      if (e instanceof ForbiddenError) throw e;
      if (!(e instanceof ValidationError)) throw e;
      problems.push(`${offer.name}: ${e.message.replace(/\n/g, " ").replace("neste JSON", "nesta aba")}`);
    }
  }
  if (!done && !problems.length) throw new ValidationError("A planilha não tem nenhuma resposta nova preenchida.");
  if (apply && done) await audit({ actorId: actor.userId, entityType: "program", entityId: programId, action: "program.import_sheet", after: { offers: done, problems: problems.length } });
  return { applied: apply, offers: done, report, problems };
}
