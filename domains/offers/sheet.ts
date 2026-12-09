// Planilha de preenchimento das ofertas (Excel): gera e lê o MESMO formato. Funções puras, sem banco.
// Uma aba por oferta: A1 = nome da oferta; a partir da linha 5, coluna E = resposta e coluna G (oculta) = chave
// "ferramenta|campo" ou "item:chave-do-item|evidencia". A importação depende de A1, E e G.
import ExcelJS from "exceljs";
import type { ToolField } from "@/lib/db/schema";
import { ValidationError } from "@/lib/errors";
import { guideFor } from "@/lib/stage-guides";
import { stageName } from "@/lib/stages";

export interface SheetTool { slug: string; name: string; fields: ToolField[]; data: Record<string, unknown>; gateKeys: string[]; stage: number }
export interface SheetOffer {
  name: string; revenueSlug: string; sourceName: string; stage: number; targetStage: number; dueDate: string | null;
  priceNote: string | null; problem: string; audience: string; tools: SheetTool[]; items: { key: string; label: string; stage: number }[];
}

const FIRST_ROW = 5;
const RESERVED = ["como usar", "resumo"];

/** Valor que a planilha já traz preenchido a partir do cadastro da oferta (não conta como resposta nova). */
export function prefill(o: { audience: string; problem: string; priceNote: string | null }, tool: string, field: string): string | null {
  if (tool === "ficha-oferta" && field === "publico") return o.audience;
  if (tool === "ficha-oferta" && field === "problema") return o.problem;
  if ((tool === "precificacao" && field === "preco") || (tool === "modelo-proposta" && field === "investimento")) return o.priceNote || null;
  return null;
}

const fill = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const PURPLE = "FF2E1260";
const line = { style: "thin" as const, color: { argb: "FFD5CEE6" } };
const BOX = { top: line, left: line, bottom: line, right: line };
const wrap = { wrapText: true, vertical: "top" as const };
const fmtDate = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "—");

function header(ws: ExcelJS.Worksheet, row: number, values: string[]) {
  values.forEach((v, i) => {
    const c = ws.getCell(row, i + 1);
    c.value = v; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(PURPLE); c.alignment = wrap; c.border = BOX;
  });
}

function sheetName(name: string, n: number, used: Set<string>) {
  const base = `${n} ${name.replace(/[\\/*?:[\]]/g, " ").replace(/\s+/g, " ").trim()}`.slice(0, 31).replace(/'+$/, "").trim();
  let out = base;
  for (let k = 2; used.has(out.toLowerCase()); k++) out = `${base.slice(0, 28)} ${k}`;
  used.add(out.toLowerCase());
  return out;
}

export async function buildWorkbook(input: { menteeName: string; date: string; offers: SheetOffer[] }): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const how = wb.addWorksheet("Como usar");
  how.getColumn(1).width = 110;
  const text: [string, boolean][] = [
    [`${input.menteeName} — etapas que faltam em cada oferta`, true],
    [`Retrato do sistema em ${fmtDate(input.date)}. Uma aba por oferta; comece pela aba Resumo.`, false],
    ["", false], ["Como preencher", true],
    ["1. Escreva apenas na coluna Resposta (amarela). Células verdes já vêm do sistema: revise e ajuste.", false],
    ['2. Comece pelas linhas marcadas como "Agora". As marcadas "Depois" são de etapas posteriores à meta.', false],
    ["3. Obrigatório = Sim precisa estar preenchido para o item contar no sistema.", false],
    ["4. Primeira venda e clientes pagantes não entram aqui: são registrados como venda no sistema.", false],
    ["5. Depois de preencher, envie o arquivo na página do programa (Planilha de preenchimento). Tudo entra como pendente até o mentor confirmar.", false],
    ["6. Não renomeie o título (célula A1) das abas nem apague colunas: é por eles que o sistema reconhece cada resposta.", false],
    ["", false], ["Cuidados", true],
    ["Não escreva nomes, contatos, dados de saúde nem informação sigilosa de clientes. Descreva perfis.", false],
    ["Antes de publicar depoimento, case, preço ou promessa de resultado, confira as regras de publicidade da sua profissão.", false],
  ];
  text.forEach(([v, bold], i) => {
    const c = how.getCell(i + 1, 1);
    c.value = v; c.alignment = wrap; c.font = { bold, size: i === 0 ? 16 : 11, color: { argb: bold ? PURPLE : "FF222222" } };
  });

  const res = wb.addWorksheet("Resumo", { views: [{ state: "frozen", xSplit: 2, ySplit: 1 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  header(res, 1, ["Aba", "Oferta", "Tipo", "Estágio atual", "Meta", "Prazo da meta", "Situação", "Preço", 'Obrigatórios "Agora"', "Preenchidos", "% pronto"]);
  [30, 52, 30, 16, 16, 13, 13, 22, 18, 13, 10].forEach((w, i) => (res.getColumn(i + 1).width = w));

  const used = new Set<string>(RESERVED);
  input.offers.forEach((o, n) => {
    const ws = wb.addWorksheet(sheetName(o.name, n + 1, used), { views: [{ state: "frozen", xSplit: 2, ySplit: 4 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [12, 34, 50, 52, 70, 12, 10].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    ws.getColumn(7).hidden = true;
    ws.getCell("A1").value = o.name;
    ws.getCell("A1").font = { bold: true, size: 15, color: { argb: PURPLE } };
    ws.getCell("A2").value = `${o.sourceName} · estágio atual: ${stageName(o.stage)} · meta: ${stageName(o.targetStage)}${o.dueDate ? ` até ${fmtDate(o.dueDate)}` : ""}${o.priceNote ? ` · preço informado: ${o.priceNote}` : " · sem preço informado"}`;
    ws.getCell("A3").value = "Só aparece o que ainda falta no sistema.";
    ws.getCell("A3").font = { italic: true, color: { argb: "FF3E7A2E" } };
    header(ws, 4, ["Quando", "Pergunta", "Como fazer", "Exemplo", "Resposta", "Obrigatório", "chave"]);

    const limit = Math.max(o.targetStage, o.stage + 1);
    const blocks = [
      ...o.tools.map((t) => ({ stage: t.stage, title: t.name, id: t.slug, gates: t.gateKeys, data: t.data, fields: t.fields })),
      ...o.items.map((i) => ({
        stage: i.stage, title: i.label, id: `item:${i.key}`, gates: [i.key], data: {} as Record<string, unknown>,
        fields: [{ key: "evidencia", label: "Evidência de que está pronto (texto curto ou link)", type: "textarea" as const, required: true }] as ToolField[],
      })),
    ].sort((a, b) => a.stage - b.stage);

    let r = FIRST_ROW;
    for (const b of blocks) {
      ws.mergeCells(r, 1, r, 6);
      const band = ws.getCell(r, 1);
      band.value = `Etapa ${b.stage} · ${stageName(b.stage)} — ${b.title}`;
      band.font = { bold: true, color: { argb: PURPLE } }; band.fill = fill("FFE9E3F7");
      r++;
      const guides = b.gates.map((k) => guideFor(k, o.revenueSlug)).filter((g) => !!g);
      const howto = guides.flatMap((g) => g!.how).join(" ");
      const example = guides[0]?.example ?? "";
      b.fields.forEach((f, j) => {
        const label = f.key === "cliente" ? "Perfil do cliente (nunca o nome)" : f.label;
        [b.stage <= limit ? "Agora" : "Depois", label, j === 0 ? howto : "", j === 0 ? example : "", null, f.required ? "Sim" : "Não", `${b.id}|${f.key}`].forEach((v, i) => {
          const c = ws.getCell(r, i + 1);
          c.value = v; c.alignment = wrap; if (i < 6) c.border = BOX;
        });
        const answer = ws.getCell(r, 5);
        const draft = b.data[f.key];
        const pre = draft != null ? (Array.isArray(draft) ? draft.join("; ") : String(draft)) : prefill(o, b.id, f.key);
        answer.value = pre;
        answer.fill = fill(pre ? "FFEAF4E4" : "FFFFF7D6");
        const options = f.options?.join(",");
        if (f.type === "select" && options && options.length < 250) answer.dataValidation = { type: "list", allowBlank: true, formulae: [`"${options}"`] };
        if (f.type === "number") answer.dataValidation = { type: "decimal", operator: "greaterThanOrEqual", allowBlank: true, showErrorMessage: true, error: "Digite um número.", formulae: [0] };
        const lines = Math.max(j === 0 ? howto.length / 62 : 0, j === 0 ? example.length / 66 : 0, (pre?.length ?? 0) / 88, label.length / 38);
        ws.getRow(r).height = Math.max(f.type === "textarea" ? 34 : 20, 15 * (Math.floor(lines) + 1));
        r++;
      });
    }

    const last = Math.max(r - 1, FIRST_ROW);
    const q = `'${ws.name.replace(/'/g, "''")}'`;
    const row = n + 2;
    const situation = o.stage >= o.targetStage ? "meta cumprida" : o.dueDate && o.dueDate < input.date ? "atrasada" : o.dueDate ? "no prazo" : "sem prazo";
    const values: ExcelJS.CellValue[] = [
      { text: ws.name, hyperlink: `#${q}!E${FIRST_ROW}` }, o.name, o.sourceName, stageName(o.stage), stageName(o.targetStage), fmtDate(o.dueDate), situation, o.priceNote || "—",
      { formula: `COUNTIFS(${q}!A${FIRST_ROW}:A${last},"Agora",${q}!F${FIRST_ROW}:F${last},"Sim")` },
      { formula: `COUNTIFS(${q}!A${FIRST_ROW}:A${last},"Agora",${q}!F${FIRST_ROW}:F${last},"Sim",${q}!E${FIRST_ROW}:E${last},"<>")` },
      { formula: `IF(I${row}=0,"—",J${row}/I${row})` },
    ];
    values.forEach((v, i) => {
      const c = res.getCell(row, i + 1);
      c.value = v; c.alignment = wrap; c.border = BOX;
    });
    res.getCell(row, 1).font = { color: { argb: "FF0563C1" }, underline: true };
    res.getCell(row, 11).numFmt = "0%";
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if ("richText" in v) return v.richText.map((t) => t.text).join("").trim();
    if ("hyperlink" in v) return cellText((v as ExcelJS.CellHyperlinkValue).text as ExcelJS.CellValue) || String(v.hyperlink);
    if ("result" in v) return cellText(v.result as ExcelJS.CellValue);
    return "";
  }
  return String(v).trim();
}

export interface ParsedSheet { sheet: string; offerName: string; tools: Record<string, Record<string, string>>; items: Record<string, string> }

export async function parseWorkbook(data: Buffer | ArrayBuffer): Promise<ParsedSheet[]> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(data as ArrayBuffer);
  } catch {
    throw new ValidationError("Não consegui ler o arquivo. Envie a planilha em formato .xlsx.");
  }
  const out: ParsedSheet[] = [];
  let offerSheets = 0;
  for (const ws of wb.worksheets) {
    if (RESERVED.includes(ws.name.trim().toLowerCase())) continue;
    const offerName = cellText(ws.getCell("A1").value);
    if (!offerName) continue;
    const parsed: ParsedSheet = { sheet: ws.name, offerName, tools: {}, items: {} };
    let keys = 0;
    for (let r = FIRST_ROW; r <= Math.min(ws.rowCount, 500); r++) {
      const m = /^([a-z0-9:-]+)\|([a-z0-9_]+)$/.exec(cellText(ws.getCell(r, 7).value));
      if (!m) continue;
      keys++;
      const value = cellText(ws.getCell(r, 5).value);
      if (!value) continue;
      if (m[1].startsWith("item:")) parsed.items[m[1].slice(5)] = value;
      else (parsed.tools[m[1]] ??= {})[m[2]] = value;
    }
    if (!keys) continue;
    offerSheets++;
    out.push(parsed);
  }
  if (!offerSheets) throw new ValidationError("Esta não é a planilha de preenchimento (não encontrei as abas de oferta com a coluna de chaves). Baixe a planilha do programa e preencha nela.");
  return out;
}
