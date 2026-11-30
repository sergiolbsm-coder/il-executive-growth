import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { lerDiagnostico, recomendarEntrada } from "@/domains/tools/diagnostico";
import { getEntry } from "@/domains/tools/service";
import { ForbiddenError } from "@/lib/authorization";
import { requireUser, toContext } from "@/lib/auth/session";
import { ValidationError } from "@/lib/errors";
import { fmtDateTime } from "@/lib/format";
import { EntryForm, ReviewButton } from "../../forms";


export const metadata: Metadata = { title: "Ferramenta" };

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  let d;
  try {
    d = await getEntry(toContext(user), id);
  } catch (e) {
    if (e instanceof ForbiddenError || e instanceof ValidationError) notFound();
    throw e;
  }
  const { entry, tool, program, mentee, offer, canReview, linkedGates } = d;
  return (
    <>
      <p className="sub"><Link href={`/app/ferramentas?p=${program.id}`}>← Ferramentas</Link> · {mentee.fullName} · {program.name}</p>
      <h1>{entry.title || tool.name}</h1>
      <p className="sub">
        {tool.name} {tool.strategic && <span className="badge">estratégica</span>}{" "}
        {entry.status === "concluida" ? (entry.reviewedAt ? <span className="stage-chip sch-cumprida">revisada pela equipe</span> : <span className="stage-chip">concluída — aguardando revisão</span>) : <span className="stage-chip sch-sem-prazo">rascunho</span>}
        {offer && <> · oferta <Link href={`/app/ofertas/${offer.id}`}>{offer.name}</Link></>} · atualizada {fmtDateTime(entry.updatedAt.toISOString())}
      </p>
      {tool.description && <p className="sub">{tool.description}</p>}
      {linkedGates.length > 0 && offer && (
        <div role="status" className="msg ok">Ao concluir, esta ferramenta comprova na oferta: {linkedGates.map((g) => g.label).join(" · ")}. {user.role === "mentorado" ? "Os itens ficam pendentes até a equipe confirmar." : ""}</div>
      )}
      <div className="card"><EntryForm entryId={entry.id} fields={tool.fields} data={entry.data} /></div>
      {tool.slug === "diagnostico-entrada" && (() => {
        const rec = recomendarEntrada(lerDiagnostico(entry.data as Record<string, unknown>));
        return (
          <div className="card">
            <h2 className="h2">Oferta de entrada recomendada</h2>
            {rec.length === 0 ? (
              <p className="sub">Nenhuma regra de trava foi acionada com as notas informadas. Salve as notas e escolha a entrada conforme o objetivo do cliente.</p>
            ) : (
              <ol>{rec.map((r, i) => <li key={r.cenario}><b>{r.cenario}</b> ({r.regra}){i === 0 ? " — prioridade" : ""}<br />{r.oferta}<br /><span className="sub">{r.porque}</span></li>)}</ol>
            )}
          </div>
        );
      })()}
      {canReview && entry.status === "concluida" && !entry.reviewedAt && (
        <div className="card">
          <h2 className="h2">Revisão da equipe</h2>
          <p className="sub">Revisar confirma os itens do checklist que estavam pendentes e ligados a esta ferramenta e faz ela contar integralmente no Score.</p>
          <ReviewButton entryId={entry.id} />
        </div>
      )}
    </>
  );
}
