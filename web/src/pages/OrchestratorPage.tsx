import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CalendarRange,
  Cpu,
  Globe,
  Hotel,
  Layers,
  Plane,
  Play,
  ShieldCheck,
  Terminal,
  Wallet,
} from "lucide-react";
import { AgentPipelinePanel } from "@/components/AgentPipelinePanel";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTrips } from "@/context/TripContext";
import { AGENTS_CATALOG } from "@/lib/tripParser";
import { cn } from "@/lib/utils";
import type { AgentId } from "@/types/travel";

const DAG_NODES: Array<{
  id: AgentId;
  stage: string;
  icon: typeof BrainCircuit;
}> = [
  { id: "planner", stage: "Stage 1 · Supervisor", icon: BrainCircuit },
  { id: "research", stage: "Stage 2A · Weather MCP", icon: Globe },
  { id: "flight", stage: "Stage 2B · Aviation MCP", icon: Plane },
  { id: "hotel", stage: "Stage 2C · Tavily MCP", icon: Hotel },
  { id: "budget", stage: "Stage 3 · Cost Synthesis", icon: Wallet },
  { id: "itinerary", stage: "Stage 4 · HITL & Finalizer", icon: CalendarRange },
];

export function OrchestratorPage() {
  const {
    trips,
    activeTrip,
    selectTrip,
    phase,
    agentStatuses,
    executionLogs,
    elapsedMs,
    runPlan,
  } = useTrips();

  const [selectedAgent, setSelectedAgent] = useState<AgentId>("planner");
  const isRunning = phase === "running" || phase === "approving";
  const selectedMeta =
    AGENTS_CATALOG.find((a) => a.id === selectedAgent) ?? AGENTS_CATALOG[0];

  const getAgentPayload = (agentId: AgentId): string => {
    if (!activeTrip) return "No trip selected yet.";
    const d = activeTrip.data;
    switch (agentId) {
      case "planner":
        return [
          `**Guardrail Allowed:** ${d.guardrail_allowed ? "Yes" : "Blocked"}`,
          d.guardrail_reason ? `**Guardrail Note:** ${d.guardrail_reason}` : "",
          `**Selected Agents:** ${(d.selected_agents || []).join(", ") || "None"}`,
          `**Supervisor Reasoning:** ${d.supervisor_reasoning || "Standard routing"}`,
          `**Extracted Constraints:**\n\`\`\`json\n${JSON.stringify(d.trip_constraints || {}, null, 2)}\n\`\`\``,
        ]
          .filter(Boolean)
          .join("\n\n");
      case "research":
        return d.weather_results || "Research/Weather agent was not routed or returned no output.";
      case "flight":
        return d.flight_results || "Flight agent was not routed for this request.";
      case "hotel":
        return d.hotel_results || "Hotel agent was not routed for this request.";
      case "budget":
        return d.budget_results || "Budget agent was not routed for this request.";
      case "itinerary":
        return d.answer || d.itinerary || "Draft itinerary not generated yet.";
    }
  };

  return (
    <div className="ai-grid-bg min-h-[calc(100vh-4rem)] text-slate-100 py-8">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Top Control Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-violet-500/20 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="ai">
                <Cpu className="h-3 w-3" aria-hidden="true" />
                LangGraph Control Plane
              </Badge>
              <Badge variant="ai-success">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                PostgresSaver Checkpointer
              </Badge>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Multi-Agent Orchestration Studio
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Inspect live LangGraph routing, MCP server bindings, and agent outputs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="orch-trip-select" className="sr-only">
              Select trip run to inspect
            </label>
            <select
              id="orch-trip-select"
              value={activeTrip?.id || ""}
              onChange={(e) => selectTrip(e.target.value)}
              className="h-9 rounded-lg border border-violet-500/30 bg-[#0e1326] px-3 text-xs font-medium text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.status.replace("_", " ")})
                </option>
              ))}
            </select>

            {activeTrip && (
              <Button
                type="button"
                variant="ai"
                size="sm"
                disabled={isRunning}
                onClick={() => void runPlan(activeTrip.prompt)}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Re-run Live
              </Button>
            )}

            <Button type="button" variant="outline-dark" size="sm" asChild>
              <Link to="/results">
                View Trip Results
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Telemetry Metrics Strip */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card theme="dark">
            <CardContent className="p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Active Thread ID
              </p>
              <p className="mt-1 truncate font-mono text-sm font-semibold text-violet-200">
                {activeTrip?.threadId || "—"}
              </p>
            </CardContent>
          </Card>
          <Card theme="dark">
            <CardContent className="p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                LLM Invocations
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {activeTrip?.data.llm_calls ?? 0}
              </p>
            </CardContent>
          </Card>
          <Card theme="dark">
            <CardContent className="p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Routed Specialists
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-300">
                {activeTrip?.data.selected_agents?.length ?? 0} / 5
              </p>
            </CardContent>
          </Card>
          <Card theme="dark">
            <CardContent className="p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                HITL Gate State
              </p>
              <p className="mt-1 font-display text-base font-semibold text-amber-300">
                {activeTrip?.status === "awaiting_review"
                  ? "Paused · Awaiting Review"
                  : activeTrip?.status === "finalized"
                    ? "Approved & Finalized"
                    : activeTrip?.status === "blocked"
                      ? "Guardrail Blocked"
                      : "Standby"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Visual Workflow DAG */}
        <Card theme="dark" className="overflow-hidden">
          <CardHeader className="border-b border-violet-500/20 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-white">
                <Activity className="h-4 w-4 text-violet-400" aria-hidden="true" />
                Agent Execution Graph (Click any node to inspect payload)
              </CardTitle>
              <span className="font-mono text-xs text-slate-400">
                START → supervisor → specialists → itinerary → human_approval → final_agent
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid gap-3 md:grid-cols-6">
              {DAG_NODES.map((node, index) => {
                const status = agentStatuses[node.id]?.status ?? "idle";
                const Icon = node.icon;
                const active = selectedAgent === node.id;
                const running = status === "running";

                return (
                  <div key={node.id} className="relative flex items-center">
                    <motion.button
                      type="button"
                      onClick={() => setSelectedAgent(node.id)}
                      whileHover={{ y: -2 }}
                      className={cn(
                        "w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-violet-400 bg-violet-600/20 shadow-lg shadow-violet-900/30"
                          : running
                            ? "border-indigo-400 bg-indigo-950/60"
                            : status === "completed"
                              ? "border-emerald-500/35 bg-emerald-950/20 hover:border-emerald-400/60"
                              : "border-slate-800 bg-slate-900/80 hover:border-violet-500/40"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-slate-400">
                          {node.stage.split("·")[0]}
                        </span>
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            running
                              ? "bg-violet-400 animate-ping"
                              : status === "completed"
                                ? "bg-emerald-400"
                                : status === "skipped"
                                  ? "bg-slate-600"
                                  : status === "blocked" || status === "error"
                                    ? "bg-rose-400"
                                    : "bg-slate-500"
                          )}
                        />
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <Icon className="h-4 w-4 text-violet-300 shrink-0" aria-hidden="true" />
                        <span className="font-display text-sm font-semibold text-white">
                          {AGENTS_CATALOG.find((a) => a.id === node.id)?.name.replace(" Agent", "")}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[10px] text-slate-400">
                        {status.toUpperCase()}
                      </p>
                    </motion.button>

                    {index < DAG_NODES.length - 1 && (
                      <div
                        className="hidden md:flex items-center justify-center pl-1 text-violet-500/50"
                        aria-hidden="true"
                      >
                        →
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Full 6-Agent Status Cards */}
        <AgentPipelinePanel
          statuses={agentStatuses}
          selectedAgentId={selectedAgent}
          onSelectAgent={setSelectedAgent}
          elapsedMs={elapsedMs}
          isRunning={isRunning}
        />

        {/* Bottom Split: Node Payload Inspector + Execution Logs */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card theme="dark" className="lg:col-span-7">
            <CardHeader className="border-b border-violet-500/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Layers className="h-4 w-4 text-violet-400" aria-hidden="true" />
                    {selectedMeta.name} Output Inspector
                  </CardTitle>
                  <p className="mt-0.5 font-mono text-xs text-slate-400">
                    Node: {selectedMeta.backendKey} · MCP: {selectedMeta.mcpTool} ({selectedMeta.transport})
                  </p>
                </div>
                <Badge variant="ai">{agentStatuses[selectedAgent]?.status ?? "idle"}</Badge>
              </div>
            </CardHeader>
            <CardContent className="max-h-[420px] overflow-y-auto p-5">
              <MarkdownView theme="dark" content={getAgentPayload(selectedAgent)} />
            </CardContent>
          </Card>

          <Card theme="dark" className="lg:col-span-5">
            <CardHeader className="border-b border-violet-500/20">
              <CardTitle className="flex items-center gap-2 text-white">
                <Terminal className="h-4 w-4 text-violet-400" aria-hidden="true" />
                Execution Event Stream
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-[420px] overflow-y-auto p-4 font-mono text-xs space-y-2">
              {executionLogs.length === 0 ? (
                <p className="text-slate-500">No events recorded for this run yet.</p>
              ) : (
                executionLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-violet-300 font-semibold">
                        [{log.agentId}]
                      </span>
                      <span className="text-slate-500">{log.timestamp}</span>
                    </div>
                    <p className="mt-1 text-slate-200 leading-relaxed">{log.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
