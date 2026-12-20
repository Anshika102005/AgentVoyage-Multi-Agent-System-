import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquareWarning, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";

interface HitlApprovalPanelProps {
  approvalRequest: string;
  busy: boolean;
  onApprove: () => Promise<void>;
  onRevise: (feedback: string) => Promise<void>;
}

export function HitlApprovalPanel({
  approvalRequest,
  busy,
  onApprove,
  onRevise,
}: HitlApprovalPanelProps) {
  const [feedback, setFeedback] = useState("");
  const [validationError, setValidationError] = useState("");

  const handleRevise = async () => {
    if (!feedback.trim()) {
      setValidationError("Add revision notes so the finalizer agent knows what to adjust.");
      return;
    }
    setValidationError("");
    await onRevise(feedback.trim());
  };

  return (
    <Card className="border-amber-300/80 bg-gradient-to-br from-amber-50/90 via-white to-indigo-50/40 shadow-md">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-slate-900">
                Human-in-the-Loop Approval Gate
              </CardTitle>
              <p className="text-xs text-slate-600">
                LangGraph paused execution at <code className="font-mono">human_approval</code>
              </p>
            </div>
          </div>
          <Badge variant="warning">Awaiting Your Review</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-sm text-slate-700">
          {approvalRequest ||
            "Review the generated draft itinerary. Approve it to produce the final polished plan, or provide revision feedback."}
        </p>

        <div>
          <label
            htmlFor="hitl-feedback"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Revision notes <span className="text-slate-400">(required only if requesting changes)</span>
          </label>
          <Textarea
            id="hitl-feedback"
            rows={3}
            value={feedback}
            onChange={(e) => {
              setFeedback(e.target.value);
              if (validationError) setValidationError("");
            }}
            placeholder="Example: Move hotel closer to Shibuya, keep Day 3 afternoon open, and trim food budget by 15%."
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? "hitl-feedback-error" : undefined}
          />
          {validationError && (
            <p
              id="hitl-feedback-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
              {validationError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="success"
            disabled={busy}
            onClick={() => void onApprove()}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Approve & Finalize Plan</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => void handleRevise()}
          >
            Request Changes & Re-run Finalizer
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
