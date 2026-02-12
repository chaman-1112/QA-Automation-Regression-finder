export interface JiraConfig {
  domain: string;
  email: string;
  apiToken: string;
}

export interface AppConfig {
  jira: JiraConfig;
  openaiKey: string;
}

export interface JiraComment {
  id: string;
  author: string;
  body: string;
  created: string;
  updated: string;
}

export interface JiraIssueLink {
  type: string;
  direction: string;
  key: string;
  summary: string;
  status: string;
}

export interface JiraTicket {
  key: string;
  summary: string;
  status: string;
  priority: string;
  assignee: string;
  reporter: string;
  description: string;
  labels: string[];
  components: string[];
  fixVersions: string[];
  issueType: string;
  created: string;
  updated: string;
  comments: JiraComment[];
  linkedIssues: JiraIssueLink[];
}

export interface ImpactArea {
  area: string;
  reason: string;
  riskLevel: "HIGH" | "MEDIUM" | "LOW";
  tickets: string[];
}

export interface TicketTest {
  id: number;
  ticket: string;
  scenario: string;
  steps: string;
  expectedResult: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
}

export interface RegressionTest {
  id: number;
  area: string;
  scenario: string;
  steps: string;
  expectedResult: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  relatedTickets: string[];
}

export interface GeneratedTestPlan {
  impactAreas: ImpactArea[];
  ticketTests: TicketTest[];
  regressionTests: RegressionTest[];
  regressionSummary: string;
}

// ── Config persistence ───────────────────────────────────────────────

export function saveConfig(config: AppConfig) {
  localStorage.setItem("app-config", JSON.stringify(config));
}

export function loadConfig(): AppConfig | null {
  const stored = localStorage.getItem("app-config");
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

// ── Jira API ─────────────────────────────────────────────────────────

async function jiraFetch(path: string, config: JiraConfig) {
  const res = await fetch("/api/jira", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      domain: config.domain,
      email: config.email,
      apiToken: config.apiToken,
      path,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    let errorMsg = `Jira error (${res.status})`;
    try {
      const errData = JSON.parse(text);
      errorMsg = errData.error || errData.message || errorMsg;
      if (errData.url) errorMsg += ` — URL: ${errData.url}`;
    } catch {
      if (text) errorMsg += `: ${text.slice(0, 200)}`;
    }
    throw new Error(errorMsg);
  }

  return res.json();
}

export async function testConnection(config: JiraConfig): Promise<string> {
  const data = await jiraFetch("/rest/api/3/myself", config);
  return data.displayName || data.name || "Connected";
}

function extractTextFromADF(node: any): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (node.type === "text") return node.text || "";
  if (node.content && Array.isArray(node.content)) {
    return node.content.map(extractTextFromADF).join("");
  }
  return "";
}

function extractDescription(fields: any): string {
  const desc = fields.description;
  if (!desc) return "No description";
  if (typeof desc === "string") return desc;
  if (desc.content) {
    return desc.content
      .map((block: any) => {
        if (block.type === "paragraph" || block.type === "heading") {
          return extractTextFromADF(block);
        }
        if (block.type === "bulletList" || block.type === "orderedList") {
          return block.content
            .map((item: any) => "  - " + extractTextFromADF(item))
            .join("\n");
        }
        if (block.type === "codeBlock") {
          return "```\n" + extractTextFromADF(block) + "\n```";
        }
        return extractTextFromADF(block);
      })
      .filter(Boolean)
      .join("\n\n");
  }
  return "No description";
}

export async function fetchTicket(
  key: string,
  config: JiraConfig
): Promise<JiraTicket> {
  const [data, commentsData] = await Promise.all([
    jiraFetch(`/rest/api/3/issue/${key}?expand=renderedFields`, config),
    jiraFetch(`/rest/api/3/issue/${key}/comment`, config).catch(() => null),
  ]);
  const fields = data.fields || {};

  const rawComments =
    commentsData?.comments || fields.comment?.comments || [];

  const comments: JiraComment[] = rawComments.map((c: any) => ({
    id: c.id,
    author: c.author?.displayName || c.author?.name || "Unknown",
    body:
      typeof c.body === "string"
        ? c.body
        : c.body?.content
          ? extractTextFromADF(c.body)
          : "No content",
    created: c.created,
    updated: c.updated,
  }));

  const linkedIssues: JiraIssueLink[] = (fields.issuelinks || []).map(
    (link: any) => {
      const isInward = !!link.inwardIssue;
      const issue = isInward ? link.inwardIssue : link.outwardIssue;
      return {
        type: link.type?.name || "Related",
        direction: isInward
          ? link.type?.inward || "inward"
          : link.type?.outward || "outward",
        key: issue?.key || "Unknown",
        summary: issue?.fields?.summary || "",
        status: issue?.fields?.status?.name || "",
      };
    }
  );

  return {
    key: data.key,
    summary: fields.summary || "",
    status: fields.status?.name || "",
    priority: fields.priority?.name || "None",
    assignee: fields.assignee?.displayName || "Unassigned",
    reporter: fields.reporter?.displayName || "Unknown",
    description: extractDescription(fields),
    labels: fields.labels || [],
    components: (fields.components || []).map((c: any) => c.name),
    fixVersions: (fields.fixVersions || []).map((v: any) => v.name),
    issueType: fields.issuetype?.name || "",
    created: fields.created || "",
    updated: fields.updated || "",
    comments,
    linkedIssues,
  };
}

export async function fetchMultipleTickets(
  keys: string[],
  config: JiraConfig
): Promise<{ tickets: JiraTicket[]; errors: { key: string; error: string }[] }> {
  const results = await Promise.allSettled(
    keys.map((key) => fetchTicket(key.trim(), config))
  );

  const tickets: JiraTicket[] = [];
  const errors: { key: string; error: string }[] = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      tickets.push(result.value);
    } else {
      errors.push({
        key: keys[index],
        error: result.reason?.message || "Unknown error",
      });
    }
  });

  return { tickets, errors };
}

// ── OpenAI Test Plan Generation ──────────────────────────────────────

export async function generateTestPlan(
  tickets: JiraTicket[],
  openaiKey: string
): Promise<GeneratedTestPlan> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ openaiKey, tickets }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(errorData.error || `Failed to generate test plan (${res.status})`);
  }

  return res.json();
}
