// Regra de trava do plano da Radial: o cenário diagnosticado (pontuações de 0 a 100) define a oferta de ENTRADA.
// Função pura; os limiares são os do plano e valem para a ferramenta "diagnostico-entrada".

export interface Diagnostico {
  publico?: string;
  processos?: number;
  indicadores?: number;
  lideranca?: number;
  empregabilidade?: number;
  eficiencia?: number;
}

export interface Recomendacao {
  cenario: string;
  regra: string;
  oferta: string;
  porque: string;
}

const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export function lerDiagnostico(data: Record<string, unknown>): Diagnostico {
  return {
    publico: typeof data.publico === "string" ? data.publico : undefined,
    processos: num(data.processos), indicadores: num(data.indicadores), lideranca: num(data.lideranca),
    empregabilidade: num(data.empregabilidade), eficiencia: num(data.eficiencia),
  };
}

/** Todas as regras que se aplicam, na ordem de prioridade do plano (a primeira é a entrada obrigatória). */
export function recomendarEntrada(d: Diagnostico): Recomendacao[] {
  const out: Recomendacao[] = [];
  const b2c = d.publico?.includes("B2C");
  if (!b2c && d.processos !== undefined && d.processos < 40)
    out.push({ cenario: "Caos operacional e alto turnover", regra: "Governança e processos abaixo de 40", oferta: "Receita 04 (Estruturação + Trilhas) ou Receita 01 (Choque de Liderança)", porque: "Treinar técnica avançada em ambiente desorganizado não retém o profissional." });
  if (!b2c && d.indicadores !== undefined && d.indicadores < 50)
    out.push({ cenario: "Fábrica no escuro", regra: "Indicadores e polivalência abaixo de 50", oferta: "Receita 02 (Sprint de Indicadores + Matriz de Habilidades)", porque: "Sem metas e competências visíveis, não há como comprovar o retorno da qualificação." });
  if (!b2c && d.lideranca !== undefined && d.lideranca < 50)
    out.push({ cenario: "Líderes operadores-sênior", regra: "Liderança abaixo de 50", oferta: "Receita 01 (Workshop), seguida da Receita 08 (Academia de Líderes)", porque: "O gargalo é a falta de líderes capazes de multiplicar conhecimento no turno." });
  if (b2c && d.empregabilidade !== undefined && d.empregabilidade < 50)
    out.push({ cenario: "Profissional operacional estagnado", regra: "Empregabilidade abaixo de 50", oferta: "Receita 01 (Imersão), seguida da Receita 08 (Mentoria de Carreira Industrial)", porque: "Prepara o profissional com método antes de conectá-lo às oportunidades." });
  if (!b2c && d.eficiencia !== undefined && d.eficiencia < 50 && d.processos !== undefined && d.processos > 60)
    out.push({ cenario: "Margem apertada em planta estruturada", regra: "Eficiência abaixo de 50 com processos acima de 60", oferta: "Receita 03 (Mentoria de Campo) ou Receita 06 (Onboarding Recorrente)", porque: "Terreno pronto para ganho rápido de margem e formação contínua de mão de obra." });
  return out;
}
