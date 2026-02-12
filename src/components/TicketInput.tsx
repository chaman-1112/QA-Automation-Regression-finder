import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  type JiraConfig,
  type JiraTicket,
  fetchMultipleTickets,
} from "@/lib/api";
import { Search, Loader2, XCircle } from "lucide-react";

interface TicketInputProps {
  config: JiraConfig;
  onTicketsFetched: (tickets: JiraTicket[]) => void;
}

export function TicketInput({ config, onTicketsFetched }: TicketInputProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ key: string; error: string }[]>([]);

  const parseKeys = (text: string): string[] => {
    return text
      .split(/[\s,;\n]+/)
      .map((k) => k.trim().toUpperCase())
      .filter((k) => /^[A-Z][A-Z0-9]+-\d+$/.test(k));
  };

  const parsedKeys = input ? parseKeys(input) : [];

  const handleAnalyze = async () => {
    if (parsedKeys.length === 0) return;

    setLoading(true);
    setErrors([]);

    try {
      const { tickets, errors: fetchErrors } = await fetchMultipleTickets(
        parsedKeys,
        config
      );
      setErrors(fetchErrors);
      onTicketsFetched(tickets);
    } catch (err: any) {
      setErrors([{ key: "General", error: err.message }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Search className="h-5 w-5" />
          Ticket Input
        </CardTitle>
        <CardDescription>
          Enter multiple Jira ticket keys separated by commas, spaces, or
          newlines (e.g., VDB-123, VDB-456)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          placeholder="VDB-123, VDB-456, VDB-789&#10;VDB-101&#10;VDB-202"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          className="font-mono"
        />

        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {parsedKeys.length > 0 ? (
              parsedKeys.map((key) => (
                <Badge key={key} variant="secondary">
                  {key}
                </Badge>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">
                No valid ticket keys detected
              </span>
            )}
          </div>
          <Button
            onClick={handleAnalyze}
            disabled={loading || parsedKeys.length === 0}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching {parsedKeys.length} ticket
                {parsedKeys.length > 1 ? "s" : ""}...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Analyze {parsedKeys.length > 0 ? `(${parsedKeys.length})` : ""}
              </>
            )}
          </Button>
        </div>

        {errors.length > 0 && (
          <div className="space-y-2">
            {errors.map((err, i) => (
              <div
                key={i}
                className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800"
              >
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>{err.key}:</strong> {err.error}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
