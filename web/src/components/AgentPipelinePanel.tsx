import { motion } from "framer-motion";
import {
  AlertCircle,
  BrainCircuit,
  CalendarRange,
  CheckCircle2,
  Clock,
  Globe,
  Hotel,
  Loader2,
  Plane,
  ShieldAlert,
  SkipForward,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AGENTS_CATALOG } from "@/lib/tripParser";
import { cn } from "@/lib/utils";
import type { AgentId, AgentRuntime, AgentStatus } from "@/types/travel";

const AGENT_ICONS: Record<AgentId, typeof BrainCircuit> = {
  planner: BrainCircuit,
  research: Globe,
  flight: Plane,
  hotel: Hotel,
  budget: Wallet,
  itinerary: CalendarRange,
};

function StatusBadge({ status }: { status: AgentStatus }) {
  switch (status) {
    case "running":
      return (
        <Badge variant="ai" className="border-violet-400/50 bg-violet-500/25 text-violet-100">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          Running
        </Badge>
      );
    case "completed":
      return (
        <Badge variant="ai-success">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Done
        </Badge>
      );
    case "queued":
      return (
        <Badge variant="ai-muted">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Queued
        </Badge>
      );
    case "skipped":
      return (
        <Badge variant="ai-muted" className="opacity-70">
          <SkipForward className="h-3 w-3" aria-hidden="true" />
          Skipped
        </Badge>
      );
    case "blocked":
      return (
        <Badge className="border-rose-500/40 bg-rose-500/20 text-rose-200">
          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
          Blocked
        </Badge>
      );
    case "error":
      return (
        <Badge className="border-rose-500/40 bg-rose-500/20 text-rose-200">
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          Error
        </Badge>
      );
    default:
      return (
        <Badge variant="ai-muted" className="opacity-80">
          Ready
        </Badge>
      );
  }
}

interface AgentPipelinePanelProps {
  statuses: Record<AgentId, AgentRuntime>;
  selectedAgentId?: AgentId;
  onSelectAgent?: (id: AgentId) => void;
  elapsedMs?: number;
  isRunning?: boolean;
  compact?: boolean;
}

export function AgentPipelinePanel({
  statuses,
  selectedAgentId,
  onSelectAgent,
  elapsedMs = 0,
  isRunning = false,
  compact = false,
}: AgentPipelinePanelProps) {
  const completedCount = AGENTS_CATALOG.filter(
    (a) => statuses[a.id]?.status === "completed"
  ).length;
  const seconds = Math.floor(elapsedMs / 1000);

  return (
    <div className="rounded-2xl border border-violet-500/25 bg-[#0a0f22] text-slate-100 shadow-2xl shadow-indigo-950/30 overflow-hidden">
      {/* Cockpit Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-500/20 bg-[#0f1631]/90 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              isRunning ? "bg-violet-400 animate-ping" : "bg-emerald-400"
            )}
            aria-hidden="true"
          />
          <div>
            <p className="font-display text-sm font-semibold text-white">
              LangGraph Multi-Agent Crew
            </p>
            <p className="font-mono text-[11px] text-slate-400">
              {isRunning
                ? `Executing workflow · ${seconds}s elapsed`
                : `${completedCount}/${AGENTS_CATALOG.length} agents synced`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-violet-400/25 bg-violet-500/10 px-2 py-0.5 font-mono text-[11px] text-violet-200">
            MCP Connected
          </span>
        </div>
      </div>

      {/* Agent Rows / Graph */}
      <div className={cn("p-4", compact ? "space-y-2.5" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3")}>
        {AGENTS_CATALOG.map((agent, index) => {
          const runtime = statuses[agent.id] ?? { status: "idle" };
          const Icon = AGENT_ICONS[agent.id];
          const isSelected = selectedAgentId === agent.id;
          const active = runtime.status === "running";

          return (
            <motion.button
              key={agent.id}
              type="button"
              onClick={() => onSelectAgent?.(agent.id)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: index * 0.04 }}
              className={cn(
                "group relative w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
                active
                  ? "border-violet-400/70 bg-violet-950/45 shadow-lg shadow-violet-900/20"
                  : isSelected
                    ? "border-indigo-400/60 bg-indigo-950/40"
                    : "border-slate-800/90 bg-[#111834]/80 hover:border-violet-500/40 hover:bg-[#151e40]"
              )}
            >
              {active && (
                <motion.div
                  layoutId="activeAgentPulse"
                  className="pointer-events-none absolute inset-0 rounded-xl border border-violet-400/50"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 1.6 }}
                />
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                      active
                        ? "border-violet-400/50 bg-violet-500/25 text-violet-200"
                        : runtime.status === "completed"
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                          : "border-slate-700 bg-slate-800/80 text-slate-300"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-400">
                        0{index + 1}
                      </span>
                      <span className="truncate font-display text-sm font-semibold text-white">
                        {agent.name}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-400">{agent.role}</p>
                  </div>
                </div>
                <StatusBadge status={runtime.status} />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
                <span className="truncate font-mono text-[11px] text-violet-300/85">
                  {runtime.summary || agent.mcpTool}
                </span>
                <span className="shrink-0 rounded bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {agent.transport}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
