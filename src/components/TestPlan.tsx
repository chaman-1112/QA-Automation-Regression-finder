import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  JiraTicket,
  GeneratedTestPlan,
} from "@/lib/api";
import { generateTestPlan } from "@/lib/api";
import {
  ClipboardCheck,
  Copy,
  Check,
  Download,
  Target,
  TestTube,
  AlertTriangle,
  Loader2,
  Link2,
  Sparkles,
  ExternalLink,
  Shield,
} from "lucide-react";

interface TestPlanProps {
  tickets: JiraTicket[];
  openaiKey: string;
  jiraDomain: string;
}

function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority || "MEDIUM").toUpperCase();
  const cls =
    p === "HIGH"
      ? "bg-red-100 text-red-800 border-red-200"
      : p === "MEDIUM"
        ? "bg-yellow-100 text-yellow-800 border-yellow-200"
        : "bg-blue-100 text-blue-800 border-blue-200";
  return (
    <Badge variant="outline" className={`text-[10px] px-1.5 ${cls}`}>
      {p}
    </Badge>
  );
}

function RiskBadge({ risk }: { risk: string }) {
  const r = (risk || "MEDIUM").toUpperCase();
  const cls =
    r === "HIGH"
      ? "bg-red-600 text-white border-red-600"
      : r === "MEDIUM"
        ? "bg-yellow-500 text-white border-yellow-500"
        : "bg-blue-500 text-white border-blue-500";
  return (
    <Badge className={`text-[10px] px-1.5 ${cls}`}>
      {r} RISK
    </Badge>
  );
}

function truncateSummary(desc: string): string {
  if (!desc || desc === "No description") return "No description available";
  const lines = desc.split("\n").filter((l) => l.trim().length > 0);
  const taken = lines.slice(0, 3).join("\n");
  return lines.length > 3 ? taken + "..." : taken;
}

function generateMarkdown(
  tickets: JiraTicket[],
  plan: GeneratedTestPlan,
  jiraDomain: string
): string {
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const d = jiraDomain.replace(/^https?:\/\//, "").split("/")[0];

  let md = `# Regression Test Plan\n**Date:** ${today}\n**Tickets Under Test:** ${tickets.map((t) => t.key).join(", ")}\n\n---\n\n`;

  // Ticket Overview
  md += `## 1. Ticket Overview\n\n| Ticket | Type | Priority | Status | Assignee | Summary |\n|--------|------|----------|--------|----------|---------|\n`;
  for (const t of tickets) {
    md += `| [${t.key}](https://${d}/browse/${t.key}) | ${t.issueType} | ${t.priority} | ${t.status} | ${t.assignee} | ${t.summary} |\n`;
  }
  md += `\n`;

  // Linked Tickets
  const links = tickets.flatMap((t) => t.linkedIssues.map((l) => ({ ...l, from: t.key })));
  if (links.length > 0) {
    md += `## 2. Linked Tickets\n\n| Ticket | Relationship | Status | Summary | From |\n|--------|-------------|--------|---------|------|\n`;
    for (const l of links) md += `| [${l.key}](https://${d}/browse/${l.key}) | ${l.direction} | ${l.status} | ${l.summary} | ${l.from} |\n`;
    md += `\n`;
  }

  // Impact Areas
  if (plan.impactAreas?.length) {
    md += `## 3. Impacted Areas\n\n| Area | Risk | Reason | Tickets |\n|------|------|--------|---------|\n`;
    for (const a of plan.impactAreas) md += `| **${a.area}** | ${a.riskLevel} | ${a.reason} | ${a.tickets.join(", ")} |\n`;
    md += `\n`;
  }

  // Ticket-Specific Tests
  if (plan.ticketTests?.length) {
    md += `## 4. Ticket-Specific Tests\n\n| # | Ticket | Priority | Scenario | Steps | Expected Result | Status |\n|---|--------|----------|----------|-------|-----------------|--------|\n`;
    for (const s of plan.ticketTests) md += `| ${s.id} | ${s.ticket} | ${s.priority} | ${s.scenario} | ${s.steps} | ${s.expectedResult} | ⬜ |\n`;
    md += `\n`;
  }

  // Regression Tests
  if (plan.regressionTests?.length) {
    md += `## 5. Regression Tests (Whole App Impact)\n\n| # | Area | Priority | Scenario | Steps | Expected Result | Related Tickets | Status |\n|---|------|----------|----------|-------|-----------------|-----------------|--------|\n`;
    for (const r of plan.regressionTests) md += `| ${r.id} | ${r.area} | ${r.priority} | ${r.scenario} | ${r.steps} | ${r.expectedResult} | ${r.relatedTickets.join(", ")} | ⬜ |\n`;
    md += `\n`;
  }

  // Regression Summary
  if (plan.regressionSummary) md += `## 6. Regression Summary\n\n${plan.regressionSummary}\n\n`;

  // Sign-off
  md += `---\n\n## Sign-off\n\n| Field | Value |\n|-------|-------|\n| Tested By | |\n| Test Date | |\n| Environment | |\n| Build/Version | |\n| Overall Result | ⬜ Pass / ⬜ Fail / ⬜ Blocked |\n`;
  return md;
}

export function TestPlan({ tickets, openaiKey, jiraDomain }: TestPlanProps) {
  const [plan, setPlan] = useState<GeneratedTestPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cleanDomain = jiraDomain.replace(/^https?:\/\//, "").split("/")[0];

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setPlan(null);
    try {
      const result = await generateTestPlan(tickets, openaiKey);
      setPlan(result);
    } catch (err: any) {
      setError(err.message || "Failed to generate test plan");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!plan) return;
    await navigator.clipboard.writeText(generateMarkdown(tickets, plan, jiraDomain));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!plan) return;
    const md = generateMarkdown(tickets, plan, jiraDomain);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `regression-test-plan-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allLinkedIssues = tickets.flatMap((t) => t.linkedIssues.map((l) => ({ ...l, fromTicket: t.key })));

  return (
    <div className="space-y-4">
      {/* Ticket Overview Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardCheck className="h-5 w-5" />
            Ticket Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-2.5 font-medium">Ticket</th>
                  <th className="text-left p-2.5 font-medium">Type</th>
                  <th className="text-left p-2.5 font-medium">Priority</th>
                  <th className="text-left p-2.5 font-medium">Status</th>
                  <th className="text-left p-2.5 font-medium">Assignee</th>
                  <th className="text-left p-2.5 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.key} className="border-b last:border-0">
                    <td className="p-2.5">
                      <a href={`https://${cleanDomain}/browse/${t.key}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline">
                        {t.key} <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="p-2.5"><Badge variant="secondary" className="text-xs">{t.issueType || "N/A"}</Badge></td>
                    <td className="p-2.5"><PriorityBadge priority={t.priority} /></td>
                    <td className="p-2.5"><Badge variant="secondary" className="text-xs">{t.status}</Badge></td>
                    <td className="p-2.5 text-xs">{t.assignee}</td>
                    <td className="p-2.5 text-xs max-w-md">
                      <p className="font-medium">{t.summary}</p>
                      <p className="text-muted-foreground mt-0.5 whitespace-pre-wrap line-clamp-3">{truncateSummary(t.description)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Linked Tickets */}
      {allLinkedIssues.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Link2 className="h-4 w-4" /> Linked Tickets
              <Badge variant="secondary" className="text-xs">{allLinkedIssues.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border divide-y">
              {allLinkedIssues.map((l, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 flex-wrap">
                  <a href={`https://${cleanDomain}/browse/${l.key}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline">
                    {l.key} <ExternalLink className="h-3 w-3" />
                  </a>
                  <Badge variant="outline" className="text-[10px]">{l.direction}</Badge>
                  <span className="text-sm flex-1 truncate">{l.summary}</span>
                  <Badge variant="secondary" className="text-xs shrink-0">{l.status}</Badge>
                  <span className="text-[10px] text-muted-foreground">from {l.fromTicket}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generate Button */}
      {!plan && !loading && (
        <div className="flex justify-center py-4">
          <Button onClick={handleGenerate} size="lg" className="gap-2">
            <Sparkles className="h-5 w-5" />
            Generate Regression Test Plan
          </Button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-primary" />
            <p className="text-sm font-medium">Generating regression test plan with AI...</p>
            <p className="text-xs text-muted-foreground mt-1">
              Analyzing {tickets.length} ticket{tickets.length > 1 ? "s" : ""} and identifying impact across the whole application
            </p>
          </CardContent>
        </Card>
      )}

      {/* Error */}
      {error && (
        <Card className="border-red-200">
          <CardContent className="py-6">
            <div className="flex items-start gap-2 text-sm text-red-800">
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Failed to generate test plan</p>
                <p className="mt-1">{error}</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={handleGenerate}>Try Again</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generated Test Plan */}
      {plan && (
        <>
          {/* Actions Bar */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Regression Test Plan
            </h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleGenerate}><Sparkles className="h-4 w-4" /> Regenerate</Button>
              <Button variant="outline" size="sm" onClick={handleCopy}>
                {copied ? <><Check className="h-4 w-4" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy Markdown</>}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}><Download className="h-4 w-4" /> Download .md</Button>
            </div>
          </div>

          {/* Impact Areas */}
          {plan.impactAreas?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Target className="h-4 w-4" />
                  Impacted Areas of VDB
                  <Badge variant="secondary" className="text-xs">{plan.impactAreas.length} areas</Badge>
                </CardTitle>
                <CardDescription>
                  Areas of the application that could be affected by these changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  {plan.impactAreas.map((area, i) => (
                    <div key={i} className="rounded-lg border p-3 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{area.area}</span>
                        <RiskBadge risk={area.riskLevel} />
                      </div>
                      <p className="text-xs text-muted-foreground">{area.reason}</p>
                      <div className="flex gap-1">
                        {area.tickets.map((tk) => (
                          <Badge key={tk} variant="outline" className="font-mono text-[10px]">{tk}</Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Ticket-Specific Tests */}
          {plan.ticketTests?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <TestTube className="h-4 w-4" />
                  Ticket-Specific Tests
                  <Badge variant="secondary" className="text-xs">{plan.ticketTests.length}</Badge>
                </CardTitle>
                <CardDescription>Tests for each ticket's specific changes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-2 font-medium w-8">#</th>
                        <th className="text-left p-2 font-medium w-24">Ticket</th>
                        <th className="text-left p-2 font-medium w-16">Priority</th>
                        <th className="text-left p-2 font-medium">Scenario</th>
                        <th className="text-left p-2 font-medium">Steps</th>
                        <th className="text-left p-2 font-medium">Expected Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plan.ticketTests.map((s) => (
                        <tr key={s.id} className="border-b last:border-0 align-top">
                          <td className="p-2 text-muted-foreground">{s.id}</td>
                          <td className="p-2"><Badge variant="outline" className="font-mono text-[10px]">{s.ticket}</Badge></td>
                          <td className="p-2"><PriorityBadge priority={s.priority} /></td>
                          <td className="p-2 font-medium">{s.scenario}</td>
                          <td className="p-2 text-muted-foreground whitespace-pre-wrap">{s.steps}</td>
                          <td className="p-2 text-muted-foreground whitespace-pre-wrap">{s.expectedResult}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Regression Tests - The Main Section */}
          {plan.regressionTests?.length > 0 && (
            <Card className="border-2 border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Shield className="h-5 w-5 text-primary" />
                  Regression Tests — Whole App Impact
                  <Badge variant="default" className="text-xs">{plan.regressionTests.length} tests</Badge>
                </CardTitle>
                <CardDescription>
                  These tests cover broader areas of VDB that could break due to the integrated changes. Run these to ensure nothing else is broken.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {plan.regressionTests.map((r) => (
                    <div key={r.id} className="rounded-lg border p-4 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-muted-foreground">#{r.id}</span>
                        <Badge variant="secondary" className="text-xs">{r.area}</Badge>
                        <PriorityBadge priority={r.priority} />
                        <div className="flex gap-1 ml-auto">
                          {r.relatedTickets?.map((tk) => (
                            <Badge key={tk} variant="outline" className="font-mono text-[10px]">{tk}</Badge>
                          ))}
                        </div>
                      </div>
                      <p className="text-sm font-medium">{r.scenario}</p>
                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <div className="rounded-md bg-muted/50 p-2.5">
                          <p className="font-semibold text-foreground mb-1">Steps:</p>
                          <p className="text-muted-foreground whitespace-pre-wrap">{r.steps}</p>
                        </div>
                        <div className="rounded-md bg-green-50 p-2.5 border border-green-100">
                          <p className="font-semibold text-green-800 mb-1">Expected Result:</p>
                          <p className="text-green-700 whitespace-pre-wrap">{r.expectedResult}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Regression Summary */}
          {plan.regressionSummary && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  Regression Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap text-muted-foreground">{plan.regressionSummary}</p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
