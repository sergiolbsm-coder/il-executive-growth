// Aplica o Plano Estratégico da Radial (pirâmide, 9 receitas, ofertas) ao mentorado mentoriaradial@gmail.com.
// Fontes: "Plano Estratégico de Portfólio e Escada Comercial — Radial.docx", "Pirâmide de Serviços — RADIAL.pdf",
// "Quadro do Método — Instituto da Liderança.pdf".
//
// Uso (por padrão só MOSTRA o que faria; nada é gravado):
//   DATABASE_URL=... ADMIN_EMAIL=<e-mail de um admin> npx tsx scripts/seed-radial.ts          # simulação
//   DATABASE_URL=... ADMIN_EMAIL=<e-mail de um admin> npx tsx scripts/seed-radial.ts --apply  # grava
// Idempotente: reaproveita mentorado/programa existentes e pula ofertas com o mesmo nome.
import { and, eq } from "drizzle-orm";
import { createMentee } from "../domains/mentees/service";
import { createOffer } from "../domains/offers/service";
import { createProgram, updateProgram } from "../domains/programs/service";
import { listTemplates } from "../domains/templates/service";
import { closeDb, getDb, schema } from "../lib/db";

const EMAIL = "mentoriaradial@gmail.com";
const MENTEE = "Radial — Performance Industrial e Carreira";
const PROGRAM = "Mentoria Radial — Da operação à liderança";
const PURPOSE =
  "Resolver o apagão de qualificação industrial mentorando profissionais de chão de fábrica para a ascensão profissional e estruturando plantas para máxima eficiência, retenção e margem.";

// Pirâmide e receitas da Radial vêm do template "Indústria — Radial (9 Receitas)" (migração 0015).
const TEMPLATE = "Indústria — Radial (9 Receitas)";

const B2B = "Diretores industriais e RH de fábrica";
const LIDERES = "Supervisores, encarregados e líderes de turno";
const OPERADORES = "Operadores, técnicos e mecânicos em ascensão";

/** Ofertas citadas nos documentos (nome, problema, público). Só entra preço quando o documento o informa. */
const OFFERS: { audienceType: "b2b" | "b2c" | "ambos"; slug: string; name: string; problem: string; audience: string; wave: number; priceNote?: string }[] = [
  // 09 · Educação Executiva e Comunitária
  { audienceType: "b2b" as const, slug: "autoridade", wave: 1, name: 'Masterclass "O Custo Invisível da Operação"', problem: "Decisores industriais não enxergam, em reais, o custo de paradas, refugo e retrabalho no turno.", audience: B2B, priceNote: "Gratuito (captação) ou R$ 47 a R$ 297" },
  { audienceType: "b2c" as const, slug: "autoridade", wave: 1, name: 'Workshop aberto "Do Chão de Fábrica à Liderança de Turno"', problem: "Bons operadores não sabem como evoluir para encarregado ou líder de turno.", audience: OPERADORES, priceNote: "Gratuito (captação) ou R$ 47 a R$ 297" },
  { audienceType: "ambos" as const, slug: "autoridade", wave: 1, name: "Palestras SIPAT e sindicatos + guias gratuitos de carreira", problem: "Falta de alcance qualificado nas duas pontas: gestores buscando produtividade e profissionais buscando ascensão.", audience: "Federações, sindicatos, indústrias (SIPAT) e profissionais de chão de fábrica", priceNote: "Gratuito (isca)" },
  // 01 · Liderança Financeira e Mentalidade de Dono
  { audienceType: "b2b" as const, slug: "workshops", wave: 1, name: 'Workshop in-company "O Custo de Cada Minuto Parado" (4h a 8h)', problem: "Supervisores e operadores-chave não traduzem parada, refugo e hora extra em reais.", audience: LIDERES },
  { audienceType: "b2c" as const, slug: "workshops", wave: 1, name: 'Imersão "Operador de Alto Valor"', problem: "Operadores competentes ficam na média e não são promovidos por falta de posicionamento profissional.", audience: OPERADORES },
  // 08 · Formação de Gestores e Mentoria de Carreira Industrial
  { audienceType: "b2b" as const, slug: "cursos", wave: 1, name: "Academia de Líderes Industriais (6 a 8 encontros)", problem: "Bons operadores promovidos a líder de turno sem preparo de gestão de pessoas e metas.", audience: "Líderes de turno e operadores promovidos" },
  { audienceType: "b2c" as const, slug: "cursos", wave: 1, name: "Mentoria de Carreira Industrial (8 a 12 semanas)", problem: "Profissionais de chão de fábrica estagnados: currículo técnico fraco, travam em entrevista e não têm plano de ascensão.", audience: "Operadores, mecânicos, eletricistas e líderes de célula" },
  // 02 · Gestão por Indicadores e Matriz de Habilidades
  { audienceType: "b2b" as const, slug: "digitais", wave: 2, name: "Sprint de Gestão à Vista e Matriz de Habilidades (ILUO) — 60 a 90 dias", problem: "Supervisores sem meta clara e sem controle de quem sabe operar cada posto.", audience: "Indústrias e plantas fabris — Diretoria industrial e supervisores" },
  { audienceType: "b2b" as const, slug: "digitais", wave: 2, name: "Rituais diários de turno (DDS / Daily Tier) e quadros de KPIs", problem: "Turnos sem rotina de acompanhamento de indicadores, o que esconde gargalos de OEE.", audience: LIDERES },
  // 03 · Performance, Eficiência e Qualificação On-the-Job
  { audienceType: "b2b" as const, slug: "instituicoes", wave: 2, name: "Diagnóstico de Perdas Financeiras (assessment)", problem: "Vazamentos de margem no chão de fábrica sem medição em reais.", audience: B2B },
  { audienceType: "b2b" as const, slug: "instituicoes", wave: 2, name: "Mentoria de Campo (OEE e refugo) — 3 a 6 meses", problem: "Refugo alto, OEE baixo e operadores críticos sem mentoria técnica no posto.", audience: "Plantas com processos estruturados e margem apertada" },
  { audienceType: "b2b" as const, slug: "instituicoes", wave: 2, name: "Padronização (POP) e redesenho de setup (SMED)", problem: "Processos sem padrão, setup longo e retrabalho entre áreas.", audience: "Gerência industrial, produção e manutenção" },
  // 04 · Governança Fabril e Trilhas de Carreira
  { audienceType: "b2b" as const, slug: "parcerias", wave: 2, name: "Playbook de Governança Fabril e Matriz RACI entre áreas", problem: "Rotinas de apontamento falhas e alçadas indefinidas entre Produção, RH, Manutenção e PCP.", audience: B2B },
  { audienceType: "b2b" as const, slug: "parcerias", wave: 2, name: "Plano de Carreira e Certificação Operacional (Operador I, II, III e Líder)", problem: "Alto turnover por falta de trilha de crescimento e de critérios de promoção interna.", audience: "RH de fábrica e diretoria industrial" },
  // 05 · Capacidade, Custos e Orçamento de Mão de Obra
  { audienceType: "b2b" as const, slug: "alto-valor", wave: 2, name: "Orçamento de custos fabris e simulação de cenários de demanda", problem: "Horas extras e contratações sem conexão entre PCP e orçamento.", audience: "Direção industrial, PCP e financeiro" },
  { audienceType: "b2b" as const, slug: "alto-valor", wave: 2, name: "ROI da qualificação x custo de turnover (sprint de 45 dias)", problem: "A fábrica não sabe quanto custa o turnover frente ao retorno de qualificar.", audience: B2B },
  // 06 · Academia de Qualificação as a Service
  { audienceType: "b2b" as const, slug: "recorrencia", wave: 3, name: "Escola Interna / Onboarding Técnico Recorrente (contrato de 12 meses)", problem: "Escassez de mão de obra pronta no mercado e alto turnover nos primeiros 90 dias.", audience: B2B, priceNote: "Retainer mensal" },
  { audienceType: "b2b" as const, slug: "recorrencia", wave: 3, name: "Auditoria mensal de rituais de liderança e relatório executivo de KPIs", problem: "Perda de eficiência ao longo do ano sem monitoramento contínuo.", audience: "Diretoria industrial", priceNote: "Retainer mensal" },
  { audienceType: "b2b" as const, slug: "recorrencia", wave: 3, name: "Academia de Líderes Recorrente", problem: "Formação de líderes de turno que não se sustenta além de uma turma.", audience: "Indústrias com contrato ativo" },
  // 07 · Business Advisory Industrial
  { audienceType: "b2b" as const, slug: "conselhos", wave: 3, name: "Conselho Consultivo Industrial", problem: "Sócios e CEOs decidem expansão, CAPEX e sucessão fabril sem apoio especializado.", audience: "Sócios e CEOs de indústrias", priceNote: "Fee mensal de conselho" },
  { audienceType: "b2b" as const, slug: "conselhos", wave: 3, name: "Estudos de viabilidade operacional e humana (expansão de planta e CAPEX)", problem: "Decisões de nova planta, automação e capital humano sem estudo de viabilidade.", audience: "Sócios e CEOs de indústrias", priceNote: "Projeto sob demanda" },
  { audienceType: "b2b" as const, slug: "conselhos", wave: 3, name: "Mentoria Executiva 1:1 para diretores e sócios", problem: "Líderes de alta decisão sem interlocutor estratégico para a gestão industrial.", audience: "Diretores industriais e sócios" },
];

async function main() {
  const apply = process.argv.includes("--apply");
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) throw new Error("Defina ADMIN_EMAIL (e-mail de um administrador existente).");
  const db = await getDb();
  const [admin] = await db.select().from(schema.users).where(eq(schema.users.email, adminEmail)).limit(1);
  if (!admin || (admin.role !== "admin" && admin.role !== "direcao")) throw new Error("ADMIN_EMAIL precisa ser de um usuário admin ou direção.");
  const actor = { userId: admin.id, role: admin.role };

  const [existingUser] = await db.select().from(schema.users).where(eq(schema.users.email, EMAIL)).limit(1);
  let [mentee] = await db.select().from(schema.mentees).where(eq(schema.mentees.email, EMAIL)).limit(1);
  console.log(`Usuário ${EMAIL}: ${existingUser ? `já existe (papel ${existingUser.role})` : "será criado como mentorado"}`);
  if (existingUser && existingUser.role !== "mentorado") throw new Error("Este e-mail já é de um usuário que não é mentorado; abortando.");
  console.log(`Mentorado: ${mentee ? "já cadastrado" : "será cadastrado"} — ${MENTEE}`);
  console.log(`Programa: ${PROGRAM} · template Indústria — Radial (pirâmide de 5 níveis, 9 receitas) · ${OFFERS.length} ofertas (estágio inicial: Ideia)`);
  if (!apply) {
    console.log("\nSimulação — nada foi gravado. Rode de novo com --apply para gravar.");
    return;
  }

  let tempPassword: string | undefined;
  if (!mentee) {
    const r = await createMentee(actor, { fullName: MENTEE, email: EMAIL, segment: "industria", createAccess: !existingUser, sendEmail: false });
    mentee = (await db.select().from(schema.mentees).where(eq(schema.mentees.id, r.mentee.id)).limit(1))[0];
    tempPassword = r.grant?.tempPassword;
  }
  if (existingUser && !mentee.userId) await db.update(schema.mentees).set({ userId: existingUser.id }).where(eq(schema.mentees.id, mentee.id));

  let [program] = await db.select().from(schema.programs).where(and(eq(schema.programs.menteeId, mentee.id), eq(schema.programs.name, PROGRAM))).limit(1);
  if (!program) {
    const tpl = (await listTemplates(actor)).find((t) => t.name === TEMPLATE);
    if (!tpl) throw new Error(`Template "${TEMPLATE}" não encontrado. Ele é criado pela migração 0015 (rodada ao subir o app).`);
    program = await createProgram(actor, { menteeId: mentee.id, templateId: tpl.id, name: PROGRAM, purpose: PURPOSE });
    console.log("Programa criado.");
  } else {
    await updateProgram(actor, program.id, { purpose: PURPOSE });
    console.log("Programa já existia; propósito atualizado.");
  }


  const have = new Set((await db.select().from(schema.offers).where(eq(schema.offers.programId, program.id))).map((o) => o.name));
  let created = 0;
  for (const o of OFFERS) {
    if (have.has(o.name)) continue;
    await createOffer(actor, program.id, { revenueSlug: o.slug, name: o.name, problem: o.problem, audience: o.audience, wave: o.wave, priceNote: o.priceNote, audienceType: o.audienceType, targetStage: 4 });
    created++;
  }
  console.log(`Ofertas criadas: ${created} (puladas por já existirem: ${OFFERS.length - created}).`);
  if (tempPassword) console.log(`\nSenha provisória do acesso (troca exigida no 1º login): ${tempPassword}\nEntregue ao titular por canal seguro; não registre em chat ou arquivo.`);
}

main().then(closeDb).catch(async (e) => {
  console.error(e.message ?? e);
  await closeDb().catch(() => {});
  process.exit(1);
});
