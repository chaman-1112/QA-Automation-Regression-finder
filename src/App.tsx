import { useState } from "react";
import { JiraConfig } from "@/components/JiraConfig";
import { TicketInput } from "@/components/TicketInput";
import { TestPlan } from "@/components/TestPlan";
import type { AppConfig, JiraTicket } from "@/lib/api";
import { Separator } from "@/components/ui/separator";
import { Settings, Target } from "lucide-react";

export default function App() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [tickets, setTickets] = useState<JiraTicket[]>([]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Jira Test Plan Generator
              </h1>
              <p className="text-sm text-muted-foreground">
                AI-powered test plans from your Jira tickets
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <JiraConfig onConfigured={setConfig} />

        {config ? (
          <>
            <Separator />
            <TicketInput config={config.jira} onTicketsFetched={setTickets} />

            {tickets.length > 0 && (
              <>
                <Separator />
                <TestPlan
                  tickets={tickets}
                  openaiKey={config.openaiKey}
                  jiraDomain={config.jira.domain}
                />
              </>
            )}
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Settings className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-lg font-medium">Configure Jira &amp; OpenAI First</p>
            <p className="text-sm">
              Enter your credentials above and test the connection to get started.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
