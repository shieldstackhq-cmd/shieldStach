import { sql } from "../db";

export interface RankedAction {
  action_type: string;
  title: string;
  description: string;
  reason: string;
  impact_score: number;
  source_type: string;
  source_id: string | null;
}

export async function generateActions(tenantId: string): Promise<RankedAction[]> {
  const actions: RankedAction[] = [];

  // 1. Incomplete compliance tasks
  const tasks = await sql`
    SELECT id, task_name, status, framework FROM compliance_tasks
    WHERE tenant_id = ${tenantId} AND status != 'done'
    ORDER BY updated_at DESC LIMIT 50
  `;
  for (const t of tasks) {
    const base = 40;
    actions.push({
      action_type: "complete_task",
      title: `Complete compliance task: ${t.task_name}`,
      description: `Task in framework ${t.framework} is incomplete`,
      reason: `Compliance task incomplete (40) = ${base}`,
      impact_score: base,
      source_type: "task",
      source_id: t.id,
    });
  }

  // 2. Draft questionnaire reviews
  const reviews = await sql`
    SELECT id, question_text, status FROM questionnaire_reviews
    WHERE tenant_id = ${tenantId} AND status = 'draft'
    ORDER BY created_at DESC LIMIT 50
  `;
  for (const r of reviews) {
    actions.push({
      action_type: "review_questionnaire",
      title: `Review draft answer: ${r.question_text?.substring(0, 60) || "Untitled"}`,
      description: "Draft questionnaire answer needs approval before sharing with buyers",
      reason: "Draft questionnaire answer not approved (60)",
      impact_score: 60,
      source_type: "answer",
      source_id: r.id,
    });
  }

  // 3. Vendors with high/medium risk
  const vendors = await sql`
    SELECT id, name, risk_level FROM vendors
    WHERE tenant_id = ${tenantId} AND (risk_level = 'high' OR risk_level = 'medium')
    ORDER BY created_at DESC LIMIT 50
  `;
  for (const v of vendors) {
    const rl = (v.risk_level || "").toLowerCase();
    const score = rl === "high" ? 70 : 45;
    actions.push({
      action_type: "remediate_finding",
      title: `Review high-risk vendor: ${v.name}`,
      description: `Vendor ${v.name} has ${rl} risk level`,
      reason: `Vendor with ${rl} risk (${score})`,
      impact_score: score,
      source_type: "vendor",
      source_id: v.id,
    });
  }

  // 4. AI systems
  const aiSystems = await sql`
    SELECT id, name, has_human_review, has_output_logging, data_classes FROM ai_systems
    WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC LIMIT 50
  `;
  for (const a of aiSystems) {
    const dataClasses = a.data_classes || [];
    const hasPII = dataClasses.includes("PII");
    const noReview = !a.has_human_review;
    const noLogging = !a.has_output_logging;

    if (noReview && hasPII) {
      actions.push({
        action_type: "remediate_finding",
        title: `Add human review for AI system with PII: ${a.name}`,
        description: `AI system ${a.name} processes PII without human review`,
        reason: "AI system with PII and no human review (90)",
        impact_score: 90,
        source_type: "ai_system",
        source_id: a.id,
      });
    } else if (noReview) {
      actions.push({
        action_type: "remediate_finding",
        title: `Add human review for AI system: ${a.name}`,
        description: `AI system ${a.name} has no human review`,
        reason: "AI system with no human review (55)",
        impact_score: 55,
        source_type: "ai_system",
        source_id: a.id,
      });
    } else if (noLogging) {
      actions.push({
        action_type: "remediate_finding",
        title: `Enable output logging for AI system: ${a.name}`,
        description: `AI system ${a.name} has no output logging`,
        reason: "AI system with no output logging (35)",
        impact_score: 35,
        source_type: "ai_system",
        source_id: a.id,
      });
    }
  }

  // 5. Open risks
  const risks = await sql`
    SELECT id, title, score, status FROM risks
    WHERE tenant_id = ${tenantId} AND status = 'open'
    ORDER BY score DESC LIMIT 50
  `;
  for (const r of risks) {
    actions.push({
      action_type: "remediate_finding",
      title: `Mitigate risk: ${r.title}`,
      description: `Open risk with score ${r.score}`,
      reason: `Open risk with score ${r.score}`,
      impact_score: r.score * 4,
      source_type: "risk",
      source_id: r.id,
    });
  }

  // Sort by impact_score desc
  actions.sort((a, b) => b.impact_score - a.impact_score);

  return actions.slice(0, 20);
}
