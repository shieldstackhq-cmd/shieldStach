// Trust graph, finding impact, and timeline routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

const router = new Hono<RouteEnv>();

router.get("/graph", authMiddleware, requireScope("trust:read"), async (c) => {
  const tenantId = c.get("tenantId");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  try { await ensureV3Tables(sql); } catch { /* ignore */ }

  const cursor = c.req.query("cursor") || "";
  const limit = 500;

  const nodes: Record<string, unknown>[] = [];
  const edges: Record<string, unknown>[] = [];
  const nodeIds = new Set<string>();

  function addNode(node: { id: string; type: string; label: string; data?: unknown }) {
    if (nodeIds.has(node.id)) return;
    nodeIds.add(node.id);
    if (nodes.length < limit) {
      nodes.push(node);
    }
  }

  function addEdge(edge: { source: string; target: string; type: string }) {
    edges.push(edge);
  }

  // Tenant node
  const tenantNodeId = `tenant:${tenantId}`;
  addNode({ id: tenantNodeId, type: "tenant", label: "Tenant", data: { id: tenantId } });

  // Scans
  const scans = await sql`SELECT id, target_url, status, created_at FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 100`;
  for (const scan of scans) {
    const scanNodeId = `scan:${scan.id}`;
    addNode({ id: scanNodeId, type: "scan", label: scan.target_url, data: { id: scan.id, status: scan.status, created_at: scan.created_at } });
    addEdge({ source: tenantNodeId, target: scanNodeId, type: "tenant_to_scan" });

    // Findings
    const findings = typeof scan.findings === "string" ? JSON.parse(scan.findings) : (scan.findings || []);
    for (let i = 0; i < findings.length; i++) {
      const f = findings[i];
      const findingId = `finding:${scan.id}:${i}`;
      addNode({ id: findingId, type: "finding", label: f.title || f.owasp_category || `Finding ${i}`, data: { index: i, severity: f.severity, owasp_category: f.owasp_category } });
      addEdge({ source: scanNodeId, target: findingId, type: "scan_to_finding" });

      // Control mapping via control_finding_map
      const controls = await sql`SELECT control_id, framework FROM control_finding_map WHERE owasp_category = ${f.owasp_category}`;
      for (const ctrl of controls) {
        const controlNodeId = `control:${ctrl.framework}:${ctrl.control_id}`;
        addNode({ id: controlNodeId, type: "control", label: ctrl.control_id, data: { framework: ctrl.framework, control_id: ctrl.control_id } });
        addEdge({ source: findingId, target: controlNodeId, type: "finding_to_control" });
      }

      // Vendor link: if the finding endpoint domain matches a vendor's domain
      const findingDomain = (f.title || "").split(" ").pop() || f.owasp_category || "";
      const vendors = await sql`SELECT id, domain FROM vendors WHERE tenant_id = ${tenantId}`;
      for (const v of vendors) {
        if (v.domain && f.owasp_category?.includes(v.domain) || f.title?.includes(v.domain)) {
          const vendorNodeId = `vendor:${v.id}`;
          addNode({ id: vendorNodeId, type: "vendor", label: v.name, data: { id: v.id, name: v.name, domain: v.domain } });
          addEdge({ source: findingId, target: vendorNodeId, type: "found" });
        }
      }

      // AI System link: if the finding endpoint domain matches an AI system's domain
      const aiSystems = await sql`SELECT id, name, provider, data_classes FROM ai_systems WHERE tenant_id = ${tenantId}`;
      for (const ai of aiSystems) {
        if (ai.data_classes && Array.isArray(ai.data_classes)) {
          for (const dc of ai.data_classes) {
            if (dc && (f.owasp_category?.includes(dc) || f.title?.includes(dc))) {
              const aiNodeId = `ai_system:${ai.id}`;
              addNode({ id: aiNodeId, type: "ai_system", label: ai.name, data: { id: ai.id, name: ai.name, provider: ai.provider } });
              addEdge({ source: findingId, target: aiNodeId, type: "found" });
            }
          }
        }
      }

      // Trust Graph v3: affects_vendor / affects_ai_system edges from propagation events
      try {
        const vEvents = await sql`SELECT vendor_id FROM vendor_risk_events WHERE tenant_id = ${tenantId} AND finding_id = ${findingId}`;
        for (const ve of vEvents) {
          const vendorNodeId = `vendor:${ve.vendor_id}`;
          addNode({ id: vendorNodeId, type: "vendor", label: ve.vendor_id, data: { id: ve.vendor_id } });
          addEdge({ source: findingId, target: vendorNodeId, type: "affects_vendor" });
        }
      } catch { /* table may not exist */ }
      try {
        const aiEvents = await sql`SELECT ai_system_id FROM ai_system_risk_events WHERE tenant_id = ${tenantId} AND finding_id = ${findingId}`;
        for (const ae of aiEvents) {
          const aiNodeId = `ai_system:${ae.ai_system_id}`;
          addNode({ id: aiNodeId, type: "ai_system", label: ae.ai_system_id, data: { id: ae.ai_system_id } });
          addEdge({ source: findingId, target: aiNodeId, type: "affects_ai_system" });
        }
      } catch { /* table may not exist */ }
    }
  }

  // Questionnaire answers
  const answers = await sql`SELECT id, question_text, framework, confidence_score FROM questionnaire_answers WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 100`;
  for (const ans of answers) {
    const ansNodeId = `answer:${ans.id}`;
    addNode({ id: ansNodeId, type: "questionnaire_answer", label: ans.question_text?.substring(0, 40) || "Answer", data: { id: ans.id, framework: ans.framework, score: ans.confidence_score } });
    addEdge({ source: tenantNodeId, target: ansNodeId, type: "tenant_to_answer" });
    let fwNodeId = '';
    if (ans.framework) {
      fwNodeId = `framework:${ans.framework}`;
      addNode({ id: fwNodeId, type: "framework", label: ans.framework, data: { framework: ans.framework } });
      addEdge({ source: ansNodeId, target: fwNodeId, type: "answer_to_framework" });
    }
    // Answer → Framework → Compliance Task linking
    if (ans.framework) {
      const tasks = await sql`SELECT id, task_name, status FROM compliance_tasks WHERE tenant_id = ${tenantId} AND framework = ${ans.framework}`;
      for (const task of tasks) {
        const taskNodeId = `task:${task.id}`;
        addNode({ id: taskNodeId, type: "compliance_task", label: task.task_name, data: { id: task.id, framework: task.framework, status: task.status } });
        addEdge({ source: fwNodeId, target: taskNodeId, type: "covers" });
      }
    }
  }

  // Compliance tasks
  const tasks = await sql`SELECT id, task_name, framework, status, evidence_url FROM compliance_tasks WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 100`;
  for (const task of tasks) {
    const taskNodeId = `task:${task.id}`;
    addNode({ id: taskNodeId, type: "compliance_task", label: task.task_name, data: { id: task.id, framework: task.framework, status: task.status } });
    addEdge({ source: tenantNodeId, target: taskNodeId, type: "tenant_to_task" });
    if (task.framework) {
      const fwNodeId = `framework:${task.framework}`;
      addNode({ id: fwNodeId, type: "framework", label: task.framework, data: { framework: task.framework } });
      addEdge({ source: taskNodeId, target: fwNodeId, type: "task_to_framework" });
    }
    if (task.evidence_url) {
      // evidence_url stores scan ID or manual reference
      const evidenceNodeId = `scan:${task.evidence_url}`;
      addEdge({ source: taskNodeId, target: evidenceNodeId, type: "task_to_evidence" });
    }
    // Task → Evidence (scan finding or manual document) - already handled above via scan_to_finding
  }

  // Vendors (also link from findings above, but add standalone vendor nodes)
  const vendors = await sql`SELECT id, name, domain FROM vendors WHERE tenant_id = ${tenantId}`;
  for (const v of vendors) {
    const vendorNodeId = `vendor:${v.id}`;
    addNode({ id: vendorNodeId, type: "vendor", label: v.name, data: { id: v.id, name: v.name, domain: v.domain } });
    // Link tenant → vendor
    addEdge({ source: tenantNodeId, target: vendorNodeId, type: "linked_to" });
  }

  // AI Systems
  const aiSystems = await sql`SELECT id, name, provider, data_classes FROM ai_systems WHERE tenant_id = ${tenantId}`;
  for (const ai of aiSystems) {
    const aiNodeId = `ai_system:${ai.id}`;
    addNode({ id: aiNodeId, type: "ai_system", label: ai.name, data: { id: ai.id, name: ai.name, provider: ai.provider, data_classes: ai.data_classes } });
    addEdge({ source: tenantNodeId, target: aiNodeId, type: "linked_to" });
  }

  // Trust events (limited)
  const events = await sql`SELECT id, event_type, resource_id, created_at FROM trust_events WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 50`;
  for (const evt of events) {
    const evtNodeId = `event:${evt.id}`;
    addNode({ id: evtNodeId, type: "trust_event", label: evt.event_type, data: { id: evt.id, event_type: evt.event_type, created_at: evt.created_at } });
    addEdge({ source: tenantNodeId, target: evtNodeId, type: "tenant_to_event" });
  }

  // Build a lookup map of node IDs for edge validation
  const nodeIdMap = new Set(nodes.map((n: Record<string, unknown>) => n.id));

  // Filter edges to only include those connecting known nodes
  const validEdges = edges.filter((e: Record<string, unknown>) => nodeIdMap.has(e.source) && nodeIdMap.has(e.target));

  return c.json({ nodes: nodes.slice(0, limit), edges: validEdges, total_nodes: nodeIds.size, cursor: null });
});

// GET /api/trust/graph/impact?finding_id=<id>
// Returns the downstream impact of a single finding:
// which controls are affected, which frameworks, which tasks, which vendors, which AI systems, and the current Trust Score impact.
router.get("/graph/impact", authMiddleware, requireScope("trust:read"), async (c) => {
  const findingId = c.req.query("finding_id");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  try { await ensureV3Tables(sql); } catch { /* ignore */ }

  if (!findingId) {
    return c.json({ error: "finding_id required", code: 400 }, 400);
  }

  // Parse finding ID to get scan id and index: finding:<scanId>:<idx>
  const match = findingId.match(/^finding:([^:]+):(\d+)$/);
  if (!match) {
    return c.json({ error: "Invalid finding_id format", code: 400 }, 400);
  }

  const scanId = match[1];
  const findingIdx = parseInt(match[2]);

  // Get the finding details
  const [scanRow] = await sql`SELECT findings FROM security_scans WHERE id = ${scanId} AND tenant_id = ${c.get("tenantId")} LIMIT 1`;
  if (!scanRow) return c.json({ error: "Scan not found", code: 404 }, 404);

  const findings = typeof scanRow.findings === "string" ? JSON.parse(scanRow.findings) : (scanRow.findings || []);
  if (findingIdx >= findings.length) return c.json({ error: "Finding not found", code: 404 }, 404);
  const f = findings[findingIdx];

  const impact: { finding: Record<string, unknown>; affected_controls: unknown[]; affected_frameworks: unknown[]; affected_tasks: unknown[]; affected_vendors: unknown[]; affected_ai_systems: unknown[]; vendor_impacts: unknown[]; ai_system_impacts: unknown[]; trust_delta: Record<string, unknown>; propagation_path: unknown[]; trust_score_delta: number } = {
    finding: { title: f.title, owasp_category: f.owasp_category, severity: f.severity },
    affected_controls: [],
    affected_frameworks: [],
    affected_tasks: [],
    affected_vendors: [],
    affected_ai_systems: [],
    vendor_impacts: [],
    ai_system_impacts: [],
    trust_delta: { current_overall: 0, projected_overall: 0, delta: 0 },
    propagation_path: [],
    trust_score_delta: 0,
  };

  // Find controls linked via control_finding_map
  const controls = await sql`SELECT control_id, framework FROM control_finding_map WHERE owasp_category = ${f.owasp_category}`;
  for (const ctrl of controls) {
    impact.affected_controls.push({ control_id: ctrl.control_id, framework: ctrl.framework });
    impact.affected_frameworks.push(ctrl.framework);
  }

  // Find tasks linked via framework
  if (f.owasp_category) {
    const fwSet = Array.from(new Set(controls.map((ctrl: Record<string, unknown>) => ctrl.framework)));
    const tasks = fwSet.length > 0
      ? await sql`SELECT id, task_name, framework, status FROM compliance_tasks WHERE tenant_id = ${c.get("tenantId")} AND framework = ANY(${fwSet})`
      : [];
    for (const task of tasks) {
      impact.affected_tasks.push({ task_id: task.id, task_name: task.task_name, framework: task.framework, status: task.status });
    }
  }

  // Vendors linked by domain match
  const findingDomain = (f.title || "").split(" ").pop() || f.owasp_category || "";
  const vendors = await sql`SELECT id, name, domain, risk_level FROM vendors WHERE tenant_id = ${c.get("tenantId")}`;
  for (const v of vendors) {
    if (v.domain && (f.owasp_category?.includes(v.domain) || f.title?.includes(v.domain))) {
      impact.affected_vendors.push({ vendor_id: v.id, name: v.name, domain: v.domain });
    }
  }

  // Trust Graph v3: vendor impacts from propagation events
  try {
    const vEvents = await sql`SELECT vendor_id, previous_risk_level, new_risk_level FROM vendor_risk_events WHERE tenant_id = ${c.get("tenantId")} AND finding_id = ${findingId}`;
    for (const ve of vEvents) {
      const [v] = await sql`SELECT name, domain FROM vendors WHERE id = ${ve.vendor_id} LIMIT 1`;
      impact.vendor_impacts.push({ vendor_id: ve.vendor_id, name: v?.name, domain: v?.domain, previous_risk: ve.previous_risk_level, new_risk: ve.new_risk_level });
      impact.propagation_path.push({ source: findingId, target: `vendor:${ve.vendor_id}`, type: "affects_vendor" });
    }
  } catch { /* table may not exist */ }

  // AI Systems linked by data_class match
  const aiSystems = await sql`SELECT id, name, provider, data_classes FROM ai_systems WHERE tenant_id = ${c.get("tenantId")}`;
  for (const ai of aiSystems) {
    if (ai.data_classes && Array.isArray(ai.data_classes)) {
      for (const dc of ai.data_classes) {
        if (dc && (f.owasp_category?.includes(dc) || f.title?.includes(dc))) {
          impact.affected_ai_systems.push({ ai_id: ai.id, name: ai.name, provider: ai.provider });
        }
      }
    }
  }

  // Trust Graph v3: AI system impacts from propagation events
  try {
    const aiEvents = await sql`SELECT ai_system_id, previous_risk, new_risk, metadata FROM ai_system_risk_events WHERE tenant_id = ${c.get("tenantId")} AND finding_id = ${findingId}`;
    for (const ae of aiEvents) {
      const [ai] = await sql`SELECT name, provider FROM ai_systems WHERE id = ${ae.ai_system_id} LIMIT 1`;
      impact.ai_system_impacts.push({ ai_system_id: ae.ai_system_id, name: ai?.name, provider: ai?.provider, previous_risk: ae.previous_risk, new_risk: ae.new_risk, permissions_warning: (ae.metadata as Record<string, unknown>)?.permissions_warning === true });
      impact.propagation_path.push({ source: findingId, target: `ai_system:${ae.ai_system_id}`, type: "affects_ai_system" });
    }
  } catch { /* table may not exist */ }

  // Trust Score delta: each critical finding = -25, high = -15, medium = -8, low = -3
  const sev = { critical: 0, high: 0, medium: 0, low: 0 };
  if (f.severity) sev[f.severity as keyof typeof sev] = (sev[f.severity as keyof typeof sev] || 0) + 1;
  impact.trust_score_delta = Math.max(0, 100 - (sev.critical * 25 + sev.high * 15 + sev.medium * 8 + sev.low * 3)) - 100; // negative delta

  // Trust Graph v3: trust_delta
  try {
    impact.trust_delta = await computeTrustDelta(sql, c.get("tenantId") as string, f);
  } catch { /* ignore */ }

  return c.json(impact);
});

// GET /api/trust/graph/timeline?limit=20
// Returns the last 20 propagation events (vendor_risk_events + ai_system_risk_events combined, sorted by created_at desc)
router.get("/graph/timeline", authMiddleware, requireScope("trust:read"), async (c) => {
  const tenantId = c.get("tenantId");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  try { await ensureV3Tables(sql); } catch { /* ignore */ }

  const rawLimit = Number(c.req.query("limit") || 20);
  const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.trunc(rawLimit))) : 20;

  let events: unknown[] = [];
  try {
    const vEvents = await sql`
      SELECT id, tenant_id, vendor_id AS entity_id, 'vendor' AS entity_type, finding_id, event_type, previous_risk_level AS previous_risk, new_risk_level AS new_risk, metadata, created_at
      FROM vendor_risk_events
      WHERE tenant_id = ${tenantId}
    `;
    const aiEvents = await sql`
      SELECT id, tenant_id, ai_system_id AS entity_id, 'ai_system' AS entity_type, finding_id, event_type, previous_risk, new_risk, metadata, created_at
      FROM ai_system_risk_events
      WHERE tenant_id = ${tenantId}
    `;
    events = [...vEvents, ...aiEvents].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, limit);
  } catch (e) {
    console.error("timeline error:", e);
  }

  return c.json(events);
});

export { router as graphRouter };
