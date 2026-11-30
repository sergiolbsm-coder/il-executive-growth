-- IL Executive Growth — 0015: ajustes da metodologia a partir do plano da Radial
--  1) template "Indústria — Radial (9 Receitas)" (receitas e pirâmide da Radial, clonado do template-base)
--  2) oferta marcada como B2B / B2C / ambos
--  4) encadeamento: cada receita indica para quais receitas "empurra" (leads_to)
--  5) ferramenta "Diagnóstico de entrada (indústria)" com a regra de trava
--  6) critério de validação por receita (validation_sales): nº de clientes pagantes exigido no estágio 6 (vazio = o do template)

ALTER TABLE offers ADD COLUMN audience_type text CHECK (audience_type IN ('b2b', 'b2c', 'ambos'));
ALTER TABLE template_revenue_sources ADD COLUMN leads_to text[] NOT NULL DEFAULT '{}';
ALTER TABLE template_revenue_sources ADD COLUMN validation_sales integer CHECK (validation_sales IS NULL OR validation_sales >= 1);
ALTER TABLE program_revenue_sources ADD COLUMN leads_to text[] NOT NULL DEFAULT '{}';
ALTER TABLE program_revenue_sources ADD COLUMN validation_sales integer CHECK (validation_sales IS NULL OR validation_sales >= 1);

INSERT INTO tools (slug, name, phase, kind, description, fields, external_url, strategic, weight, sort) VALUES
('diagnostico-entrada', 'Diagnóstico de entrada (indústria)', 'levantamento', 'declarativa',
 'Pontua de 0 a 100 cinco dimensões da planta ou do profissional e indica a oferta de entrada pela regra de trava. Use antes de propor a primeira oferta.',
 $j$[
  {"key":"publico","label":"Quem é diagnosticado?","type":"select","options":["Indústria / planta (B2B)","Profissional de chão de fábrica (B2C)"],"required":true},
  {"key":"processos","label":"Governança e processos (0 a 100)","type":"number","required":true,"help":"POP, apontamento de produção, rotinas. Abaixo de 40 = caos operacional."},
  {"key":"indicadores","label":"Indicadores e polivalência (0 a 100)","type":"number","required":true,"help":"Metas claras por turno e controle de quem opera cada posto."},
  {"key":"lideranca","label":"Liderança (0 a 100)","type":"number","required":true,"help":"Encarregados que desenvolvem o time, e não só operam."},
  {"key":"empregabilidade","label":"Empregabilidade e posicionamento (0 a 100)","type":"number","required":false,"help":"Para profissionais: currículo técnico, entrevista, plano de carreira."},
  {"key":"eficiencia","label":"Eficiência (0 a 100)","type":"number","required":true,"help":"OEE, refugo, setup e disponibilidade."},
  {"key":"observacoes","label":"Observações do diagnóstico","type":"textarea","required":false}
 ]$j$::jsonb, NULL, false, 2, 13);

-- Clona o template-base para a indústria
INSERT INTO program_templates (name, segment, model, notes, score_weights)
SELECT 'Indústria — Radial (9 Receitas)', 'industria', 'executive',
       'Receitas e pirâmide da Radial (indústria B2B + carreira industrial B2C), clonadas do template-base. Os identificadores internos das receitas seguem o template-base.',
       score_weights
FROM program_templates WHERE name = 'Base IDL — 9 Fontes de Receita' AND version = 1;

INSERT INTO template_revenue_sources (template_id, slug, name, level, sort, role, is_motor)
SELECT n.id, s.slug, s.name, s.level, s.sort, s.role, s.is_motor
FROM program_templates n, template_revenue_sources s JOIN program_templates b ON b.id = s.template_id
WHERE n.name = 'Indústria — Radial (9 Receitas)' AND n.version = 1 AND b.name = 'Base IDL — 9 Fontes de Receita' AND b.version = 1;

INSERT INTO template_pyramid_levels (template_id, level, name, volume, ticket, effort, role)
SELECT n.id, l.level, l.name, l.volume, l.ticket, l.effort, l.role
FROM program_templates n, template_pyramid_levels l JOIN program_templates b ON b.id = l.template_id
WHERE n.name = 'Indústria — Radial (9 Receitas)' AND n.version = 1 AND b.name = 'Base IDL — 9 Fontes de Receita' AND b.version = 1;

INSERT INTO template_gates (template_id, stage, key, label, kind, threshold, required, sort)
SELECT n.id, g.stage, g.key, g.label, g.kind, g.threshold, g.required, g.sort
FROM program_templates n, template_gates g JOIN program_templates b ON b.id = g.template_id
WHERE n.name = 'Indústria — Radial (9 Receitas)' AND n.version = 1 AND b.name = 'Base IDL — 9 Fontes de Receita' AND b.version = 1;

INSERT INTO template_kpis (template_id, key, label, grp, weekly_target, sort)
SELECT n.id, k.key, k.label, k.grp, k.weekly_target, k.sort
FROM program_templates n, template_kpis k JOIN program_templates b ON b.id = k.template_id
WHERE n.name = 'Indústria — Radial (9 Receitas)' AND n.version = 1 AND b.name = 'Base IDL — 9 Fontes de Receita' AND b.version = 1;

INSERT INTO template_tools (template_id, tool_slug)
SELECT n.id, tt.tool_slug
FROM program_templates n, template_tools tt JOIN program_templates b ON b.id = tt.template_id
WHERE n.name = 'Indústria — Radial (9 Receitas)' AND n.version = 1 AND b.name = 'Base IDL — 9 Fontes de Receita' AND b.version = 1;
INSERT INTO template_tools (template_id, tool_slug)
SELECT id, 'diagnostico-entrada' FROM program_templates WHERE name = 'Indústria — Radial (9 Receitas)' AND version = 1;

-- Receitas da Radial (o slug interno não muda) e o que cada uma "empurra"
UPDATE template_revenue_sources s SET name = v.name, level = v.level, leads_to = v.leads_to::text[]
FROM (VALUES
  ('autoridade',   '09 · Educação Executiva e Comunitária',                         1, '{workshops,cursos}'),
  ('workshops',    '01 · Liderança Financeira e Mentalidade de Dono',               2, '{digitais,instituicoes,cursos}'),
  ('cursos',       '08 · Formação de Gestores e Mentoria de Carreira Industrial',   2, '{digitais,instituicoes,recorrencia}'),
  ('digitais',     '02 · Gestão por Indicadores e Matriz de Habilidades',           3, '{instituicoes,parcerias,alto-valor}'),
  ('instituicoes', '03 · Performance, Eficiência e Qualificação On-the-Job',        3, '{parcerias,alto-valor,conselhos}'),
  ('parcerias',    '04 · Governança Fabril e Trilhas de Carreira',                  3, '{alto-valor,recorrencia,conselhos}'),
  ('alto-valor',   '05 · Capacidade, Custos e Orçamento de Mão de Obra',            3, '{recorrencia,conselhos}'),
  ('recorrencia',  '06 · Academia de Qualificação as a Service',                    4, '{conselhos,cursos,instituicoes}'),
  ('conselhos',    '07 · Business Advisory Industrial',                             5, '{instituicoes,parcerias,recorrencia,cursos}')
) AS v(slug, name, level, leads_to), program_templates t
WHERE s.template_id = t.id AND t.name = 'Indústria — Radial (9 Receitas)' AND t.version = 1 AND s.slug = v.slug;

UPDATE template_pyramid_levels l SET name = v.name, volume = v.volume, ticket = v.ticket, effort = v.effort, role = v.role
FROM (VALUES
  (1, 'Autoridade e Alcance',          'Muito alto (milhares de impactados)',      'Baixo ($) ou gratuito',  'Inicial (atração)',                  'Alimentar o topo do funil duplo (B2B e B2C) com baixo CAC'),
  (2, 'Líderes e Carreiras',           'Alto (turmas B2B + mentorados B2C)',        'Médio ($)',              'Médio (episódico/modular)',          'Validar o método, formar banco de talentos e abrir o Nível 3'),
  (3, 'Transformação Organizacional',  'Médio (20 a 40 projetos/ano)',              'Alto ($$)',              'Médio/Alto (tático-operacional)',    'Gerar cases de ROI e converter para o Nível 4'),
  (4, 'Escala e Crescimento',          'Baixo (10 a 25 contratos ativos)',          'Alto ($$ — MRR)',        'Alto (mensal/quinzenal)',            'Previsibilidade de caixa recorrente'),
  (5, 'Influência e Legado',           'Muito baixo (3 a 8 indústrias/ano)',        'Muito alto ($$$)',       'Muito alto (sócio-sócio)',           'Maximizar margem, autoridade de elite e blindagem de carteira')
) AS v(level, name, volume, ticket, effort, role), program_templates t
WHERE l.template_id = t.id AND t.name = 'Indústria — Radial (9 Receitas)' AND t.version = 1 AND l.level = v.level;
