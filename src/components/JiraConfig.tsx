import { useState, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  type JiraConfig as JiraConfigType,
  type AppConfig,
  saveConfig,
  loadConfig,
  testConnection,
} from "@/lib/api";
import { Settings, CheckCircle, XCircle, Loader2, Eye, EyeOff, Key } from "lucide-react";

interface JiraConfigProps {
  onConfigured: (config: AppConfig) => void;
}

export function JiraConfig({ onConfigured }: JiraConfigProps) {
  const [domain, setDomain] = useState("");
  const [email, setEmail] = useState("");
  const [apiToken, setApiToken] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [showToken, setShowToken] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);

  useEffect(() => {
    const saved = loadConfig();
    if (saved) {
      setDomain(saved.jira.domain);
      setEmail(saved.jira.email);
      setApiToken(saved.jira.apiToken);
      setOpenaiKey(saved.openaiKey);
      onConfigured(saved);
    }
  }, []);

  const buildConfig = (): AppConfig => ({
    jira: { domain, email, apiToken },
    openaiKey,
  });

  const handleSave = () => {
    const config = buildConfig();
    saveConfig(config);
    onConfigured(config);
    setStatus({ type: "success", message: "Configuration saved!" });
  };

  const handleTest = async () => {
    if (!domain || !email || !apiToken) {
      setStatus({ type: "error", message: "Please fill in all Jira fields first." });
      return;
    }
    if (!openaiKey) {
      setStatus({ type: "error", message: "Please enter your OpenAI API key." });
      return;
    }

    setTesting(true);
    setStatus(null);

    try {
      const config = buildConfig();
      const displayName = await testConnection(config.jira);
      saveConfig(config);
      onConfigured(config);
      setStatus({
        type: "success",
        message: `Connected to Jira! Welcome, ${displayName}`,
      });
    } catch (err: any) {
      setStatus({
        type: "error",
        message: err.message || "Failed to connect to Jira",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Settings className="h-5 w-5" />
          Configuration
        </CardTitle>
        <CardDescription>
          Connect to Jira Cloud and OpenAI to generate AI-powered test plans
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Jira Section */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Jira Domain</label>
            <Input
              placeholder="yourcompany.atlassian.net"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">
              e.g. vdbapp.atlassian.net
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Jira API Token</label>
            <div className="relative">
              <Input
                type={showToken ? "text" : "password"}
                placeholder="Jira API token"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              <a
                href="https://id.atlassian.com/manage-profile/security/api-tokens"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Generate token here
              </a>
            </p>
          </div>
        </div>

        {/* OpenAI Section */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium flex items-center gap-1.5">
            <Key className="h-3.5 w-3.5" />
            OpenAI API Key
          </label>
          <div className="relative">
            <Input
              type={showOpenaiKey ? "text" : "password"}
              placeholder="sk-..."
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowOpenaiKey(!showOpenaiKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showOpenaiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Used to generate test plans with GPT-4o-mini.{" "}
            <a
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Get your key here
            </a>
          </p>
        </div>

        <div className="flex gap-2">
          <Button onClick={handleTest} disabled={testing} variant="outline">
            {testing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Testing...
              </>
            ) : (
              "Test Connection"
            )}
          </Button>
          <Button onClick={handleSave}>Save</Button>
        </div>

        {status && (
          <div
            className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
              status.type === "success"
                ? "bg-green-50 text-green-800 border border-green-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {status.type === "success" ? (
              <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            {status.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
