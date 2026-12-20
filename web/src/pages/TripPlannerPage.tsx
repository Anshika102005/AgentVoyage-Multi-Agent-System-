import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  PieChart,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Terminal,
} from "lucide-react";
import { AgentPipelinePanel } from "@/components/AgentPipelinePanel";
import { HitlApprovalPanel } from "@/components/HitlApprovalPanel";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useTrips } from "@/context/TripContext";
import { DESTINATION_PRESETS } from "@/lib/demoTrips";

const TRAVEL_STYLES = ["Balanced", "Budget Backpacker", "Cultural & Foodie", "Mid-Range Comfort", "Luxury"];

export function TripPlannerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeTrip,
    phase,
    agentStatuses,
    executionLogs,
    elapsedMs,
    errorMessage,
    runPlan,
    submitApproval,
    cancelRun,
    clearError,
  } = useTrips();

  const [origin, setOrigin] = useState("Delhi");
  const [destination, setDestination] = useState("Tokyo");
  const [duration, setDuration] = useState("5 days");
  const [budget, setBudget] = useState("1500 USD");
  const [travelStyle, setTravelStyle] = useState("Cultural & Foodie");
  const [prompt, setPrompt] = useState(
    "Plan a 5 day trip to Tokyo from Delhi including flights, mid-range hotels, weather forecast, and sightseeing under 1500 USD."
  );

  useEffect(() => {
    const navState = location.state as { initialPrompt?: string; autoRun?: boolean } | null;
    if (navState?.initialPrompt) {
      setPrompt(navState.initialPrompt);
      if (navState.autoRun) {
        void runPlan(navState.initialPrompt);
      }
      window.history.replaceState({}, "");
    }
  }, [location.state, runPlan]);

  const buildBriefFromFields = () => {
    const composed = `Plan a ${duration.trim() || "5 day"} trip to ${
      destination.trim() || "Tokyo"
    } from ${origin.trim() || "Delhi"} with flights, hotels, weather forecast, and sightseeing (${travelStyle} style) under ${
      budget.trim() || "1500 USD"
    }.`;
    setPrompt(composed);
  };

  const isBusy = phase === "running" || phase === "approving";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isBusy) return;
    await runPlan(prompt);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Heading */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              AI Trip Planner
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Brief the multi-agent studio
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/orchestrator">Full AI Orchestrator</Link>
            </Button>
            {activeTrip && (
              <Button variant="default" size="sm" asChild>
                <Link to="/results">
                  Open Trip Results
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Clean Light Travel Composer + Results/HITL */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    Trip Parameters & Brief
                  </CardTitle>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={buildBriefFromFields}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Sync fields to brief
                  </Button>
                </div>
              </CardHeader>

              <CardContent>
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="origin-input" className="mb-1 block text-xs font-medium text-slate-600">
                        Origin City
                      </label>
                      <Input
                        id="origin-input"
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                        placeholder="e.g., Delhi, Dhaka, London"
                      />
                    </div>
                    <div>
                      <label htmlFor="destination-input" className="mb-1 block text-xs font-medium text-slate-600">
                        Destination
                      </label>
                      <Input
                        id="destination-input"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="e.g., Tokyo, Paris, Bali"
                      />
                    </div>
                    <div>
                      <label htmlFor="duration-input" className="mb-1 block text-xs font-medium text-slate-600">
                        Duration
                      </label>
                      <Input
                        id="duration-input"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="e.g., 5 days"
                      />
                    </div>
                    <div>
                      <label htmlFor="budget-input" className="mb-1 block text-xs font-medium text-slate-600">
                        Target Budget
                      </label>
                      <Input
                        id="budget-input"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        placeholder="e.g., 1500 USD or 2 lakh BDT"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-slate-600">
                      Travel Style
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {TRAVEL_STYLES.map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setTravelStyle(style)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            travelStyle === style
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="trip-brief" className="text-xs font-medium text-slate-600">
                        Natural-Language Prompt (sent to LangGraph Supervisor)
                      </label>
                      <span className="font-mono text-[11px] text-slate-400">
                        {prompt.length} chars
                      </span>
                    </div>
                    <Textarea
                      id="trip-brief"
                      rows={4}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Describe destinations, flight preferences, hotel neighborhood, and budget..."
                      required
                    />
                  </div>

                  {/* Quick presets */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs text-slate-500 mr-1">Examples:</span>
                    {DESTINATION_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPrompt(p.prompt)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button type="submit" size="lg" disabled={isBusy || !prompt.trim()}>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{isBusy ? "Agents Running..." : "Launch Multi-Agent Plan"}</span>
                    </Button>
                    {isBusy && (
                      <Button type="button" variant="outline" onClick={cancelRun}>
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel Run
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Backend orchestration error</p>
                    <p className="mt-0.5 text-rose-800">{errorMessage}</p>
                  </div>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={clearError}>
                  Dismiss
                </Button>
              </div>
            )}

            {/* Guardrail Blocked Notice */}
            {phase === "blocked" && activeTrip && (
              <Card className="border-rose-200 bg-rose-50/70">
                <CardContent className="flex items-start gap-3 p-5">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-rose-950">
                      Request blocked by travel input guardrail
                    </h3>
                    <p className="mt-1 text-sm text-rose-800">
                      {activeTrip.data.guardrail_reason || activeTrip.data.answer}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Human-in-the-Loop Approval Panel */}
            {(phase === "review" || phase === "approving") && activeTrip && (
              <div className="space-y-4">
                <HitlApprovalPanel
                  approvalRequest={activeTrip.data.approval_request}
                  busy={phase === "approving"}
                  onApprove={async () => {
                    const updated = await submitApproval(true);
                    if (updated) navigate("/results");
                  }}
                  onRevise={async (feedback) => {
                    const updated = await submitApproval(false, feedback);
                    if (updated) navigate("/results");
                  }}
                />
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Draft Itinerary Preview</CardTitle>
                      <Badge variant="warning">Draft</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <MarkdownView
                      content={activeTrip.data.itinerary || activeTrip.data.answer}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Finalized Trip Quick Summary Banner */}
            {phase === "final" && activeTrip && (
              <Card className="border-emerald-200 bg-emerald-50/60">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {activeTrip.title} is ready
                      </h3>
                      <p className="text-sm text-slate-600">
                        Thread <code className="font-mono text-xs">{activeTrip.threadId}</code> ·{" "}
                        {activeTrip.data.llm_calls} LLM calls completed
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => navigate("/results")}>
                      View Interactive Map & Itinerary
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => navigate("/budget")}>
                      <PieChart className="h-3.5 w-3.5" aria-hidden="true" />
                      Budget Analytics
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Hybrid Dark Navy/Purple Live Agent Cockpit */}
          <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-20">
            <AgentPipelinePanel
              statuses={agentStatuses}
              elapsedMs={elapsedMs}
              isRunning={isBusy}
              compact
            />

            {/* Live Telemetry Terminal */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#070a14] p-4 text-slate-200 shadow-xl">
              <div className="mb-2.5 flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-violet-300">
                  <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                  Live Execution Trace
                </span>
                {activeTrip && (
                  <span className="font-mono text-[11px] text-slate-400">
                    {activeTrip.threadId.slice(0, 18)}
                  </span>
                )}
              </div>

              <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1 font-mono text-xs">
                {executionLogs.length === 0 ? (
                  <p className="text-slate-500">
                    Submit a trip brief to stream LangGraph agent transitions and MCP calls.
                  </p>
                ) : (
                  executionLogs.map((entry) => (
                    <div key={entry.id} className="flex items-start gap-2 leading-relaxed">
                      <span className="shrink-0 text-slate-500">{entry.timestamp}</span>
                      <span
                        className={
                          entry.level === "error"
                            ? "text-rose-400"
                            : entry.level === "warn"
                              ? "text-amber-300"
                              : entry.level === "success"
                                ? "text-emerald-300"
                                : "text-violet-300"
                        }
                      >
                        [{entry.agentId}]
                      </span>
                      <span className="text-slate-200">{entry.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
