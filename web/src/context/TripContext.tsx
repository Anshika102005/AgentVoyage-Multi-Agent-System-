import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ApiError, approveTrip, checkHealth, planTrip, type HealthResponse } from "@/lib/api";
import { INITIAL_DEMO_TRIPS } from "@/lib/demoTrips";
import { AGENTS_CATALOG } from "@/lib/tripParser";
import type {
  AgentId,
  AgentRuntime,
  ExecutionLogEntry,
  SavedTrip,
  TravelApiResponse,
} from "@/types/travel";

const STORAGE_KEY = "agentvoyage_trips_v2";
const ACTIVE_ID_KEY = "agentvoyage_active_trip_v2";

export type ExecutionPhase =
  | "idle"
  | "running"
  | "review"
  | "approving"
  | "final"
  | "blocked"
  | "error";

type AgentStatusMap = Record<AgentId, AgentRuntime>;

function createIdleStatuses(): AgentStatusMap {
  return {
    planner: { status: "idle" },
    research: { status: "idle" },
    flight: { status: "idle" },
    hotel: { status: "idle" },
    budget: { status: "idle" },
    itinerary: { status: "idle" },
  };
}

function statusesFromTrip(trip: SavedTrip): AgentStatusMap {
  const map = createIdleStatuses();
  const data = trip.data;

  if (!data.guardrail_allowed) {
    map.planner = { status: "blocked", summary: data.guardrail_reason || "Blocked by guardrail" };
    return map;
  }

  map.planner = {
    status: "completed",
    summary: data.supervisor_reasoning || "Routed specialist crew",
  };

  const selected = new Set(data.selected_agents || []);
  const check = (backendKey: string, hasOutput: boolean, summary: string): AgentRuntime => {
    if (!selected.has(backendKey)) {
      return { status: "skipped", summary: "Not required for this brief" };
    }
    return {
      status: hasOutput ? "completed" : "completed",
      summary,
    };
  };

  map.flight = check("flight_agent", Boolean(data.flight_results), "Routes & airlines analyzed");
  map.hotel = check("hotel_agent", Boolean(data.hotel_results), "Neighborhoods & stays curated");
  map.research = check("weather_agent", Boolean(data.weather_results), "Weather & forecast retrieved");
  map.budget = check("budget_agent", Boolean(data.budget_results), "Cost feasibility assessed");
  map.itinerary = {
    status: data.requires_approval ? "running" : "completed",
    summary: data.requires_approval
      ? "Paused at HITL approval gate"
      : "Finalized day-by-day plan",
  };

  return map;
}

function deriveTripTitle(data: TravelApiResponse, prompt: string): string {
  const dest = data.trip_constraints?.destination?.trim();
  const dur = data.trip_constraints?.duration?.trim();
  if (dest && dur) return `${dest} · ${dur}`;
  if (dest) return `${dest} AI Trip Plan`;
  const trimmed = prompt.trim();
  return trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed || "Custom Trip Plan";
}

function loadStoredTrips(): SavedTrip[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_TRIPS;
    const parsed = JSON.parse(raw) as SavedTrip[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_DEMO_TRIPS;
  } catch {
    return INITIAL_DEMO_TRIPS;
  }
}

interface TripContextValue {
  trips: SavedTrip[];
  activeTrip: SavedTrip | null;
  phase: ExecutionPhase;
  agentStatuses: AgentStatusMap;
  executionLogs: ExecutionLogEntry[];
  elapsedMs: number;
  errorMessage: string | null;
  apiHealth: HealthResponse | null;
  healthChecking: boolean;
  refreshHealth: () => Promise<void>;
  selectTrip: (id: string) => void;
  deleteTrip: (id: string) => void;
  runPlan: (prompt: string) => Promise<SavedTrip | null>;
  submitApproval: (approved: boolean, feedback?: string) => Promise<SavedTrip | null>;
  cancelRun: () => void;
  clearError: () => void;
  resetActive: () => void;
}

const TripContext = createContext<TripContextValue | undefined>(undefined);

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [trips, setTrips] = useState<SavedTrip[]>(loadStoredTrips);
  const [activeTripId, setActiveTripId] = useState<string | null>(() => {
    const saved = localStorage.getItem(ACTIVE_ID_KEY);
    return saved || INITIAL_DEMO_TRIPS[0]?.id || null;
  });
  const [phase, setPhase] = useState<ExecutionPhase>("idle");
  const [agentStatuses, setAgentStatuses] = useState<AgentStatusMap>(() => {
    const initial = loadStoredTrips()[0];
    return initial ? statusesFromTrip(initial) : createIdleStatuses();
  });
  const [executionLogs, setExecutionLogs] = useState<ExecutionLogEntry[]>(() => {
    const initial = loadStoredTrips()[0];
    return initial?.agentRunLog ?? [];
  });
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [apiHealth, setApiHealth] = useState<HealthResponse | null>(null);
  const [healthChecking, setHealthChecking] = useState(true);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepTimersRef = useRef<number[]>([]);

  const activeTrip = trips.find((t) => t.id === activeTripId) ?? trips[0] ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
    } catch {
      // Ignore quota errors
    }
  }, [trips]);

  useEffect(() => {
    if (activeTripId) {
      localStorage.setItem(ACTIVE_ID_KEY, activeTripId);
    }
  }, [activeTripId]);

  const refreshHealth = useCallback(async () => {
    setHealthChecking(true);
    const res = await checkHealth();
    setApiHealth(res);
    setHealthChecking(false);
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const stopTimers = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stepTimersRef.current.forEach((id) => window.clearTimeout(id));
    stepTimersRef.current = [];
  }, []);

  const appendLog = useCallback(
    (agentId: AgentId | "system", level: ExecutionLogEntry["level"], message: string) => {
      const now = new Date();
      const timestamp = now.toTimeString().slice(0, 8);
      setExecutionLogs((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp,
          agentId,
          level,
          message,
        },
      ]);
    },
    []
  );

  const startLiveAgentProgress = useCallback(() => {
    setAgentStatuses({
      planner: { status: "running", summary: "Checking travel guardrail & routing" },
      research: { status: "queued", summary: "Waiting on planner" },
      flight: { status: "queued", summary: "Waiting on planner" },
      hotel: { status: "queued", summary: "Waiting on planner" },
      budget: { status: "queued", summary: "Waiting on specialist data" },
      itinerary: { status: "queued", summary: "Waiting on budget synthesis" },
    });
    setExecutionLogs([]);
    appendLog("planner", "info", "Supervisor validating brief against travel guardrail...");

    const stages: Array<{ delay: number; agent: AgentId; msg: string; nextRunning: AgentId[] }> = [
      {
        delay: 2500,
        agent: "planner",
        msg: "Planner extracted constraints and dispatched specialist crew.",
        nextRunning: ["flight", "hotel", "research"],
      },
      {
        delay: 7000,
        agent: "flight",
        msg: "Flight Agent querying AviationStack MCP for airport & carrier intel.",
        nextRunning: ["flight", "hotel", "research"],
      },
      {
        delay: 12000,
        agent: "hotel",
        msg: "Hotel Agent querying Tavily MCP for live neighborhood & hotel matches.",
        nextRunning: ["hotel", "research"],
      },
      {
        delay: 17000,
        agent: "research",
        msg: "Research Agent fetching current weather & 5-day forecast via OpenWeather MCP.",
        nextRunning: ["budget"],
      },
      {
        delay: 23000,
        agent: "budget",
        msg: "Budget Agent analyzing total affordability & risk categories.",
        nextRunning: ["itinerary"],
      },
    ];

    stages.forEach((stage) => {
      const id = window.setTimeout(() => {
        appendLog(stage.agent, "info", stage.msg);
        setAgentStatuses((prev) => {
          const next = { ...prev };
          const order: AgentId[] = ["planner", "flight", "hotel", "research", "budget", "itinerary"];
          const currentIdx = order.indexOf(stage.agent);
          order.forEach((key, idx) => {
            if (idx < currentIdx && next[key].status === "running") {
              next[key] = { status: "completed", summary: "Completed" };
            }
          });
          stage.nextRunning.forEach((key) => {
            if (next[key].status !== "completed") {
              next[key] = {
                status: "running",
                summary: AGENTS_CATALOG.find((a) => a.id === key)?.role,
              };
            }
          });
          return next;
        });
      }, stage.delay);
      stepTimersRef.current.push(id);
    });
  }, [appendLog]);

  const selectTrip = useCallback(
    (id: string) => {
      const target = trips.find((t) => t.id === id);
      if (!target) return;
      setActiveTripId(id);
      setErrorMessage(null);
      setAgentStatuses(statusesFromTrip(target));
      setExecutionLogs(target.agentRunLog);
      setPhase(
        target.status === "blocked"
          ? "blocked"
          : target.status === "awaiting_review"
            ? "review"
            : "final"
      );
    },
    [trips]
  );

  const deleteTrip = useCallback(
    (id: string) => {
      setTrips((prev) => {
        const filtered = prev.filter((t) => t.id !== id);
        if (activeTripId === id) {
          const next = filtered[0] ?? null;
          setActiveTripId(next?.id ?? null);
          if (next) {
            setAgentStatuses(statusesFromTrip(next));
            setExecutionLogs(next.agentRunLog);
          } else {
            setAgentStatuses(createIdleStatuses());
            setExecutionLogs([]);
          }
        }
        return filtered;
      });
    },
    [activeTripId]
  );

  const cancelRun = useCallback(() => {
    abortRef.current?.abort();
    stopTimers();
    setPhase("idle");
    setAgentStatuses(createIdleStatuses());
    appendLog("system", "warn", "Run cancelled by user.");
  }, [appendLog, stopTimers]);

  const runPlan = useCallback(
    async (prompt: string): Promise<SavedTrip | null> => {
      const cleanPrompt = prompt.trim();
      if (!cleanPrompt) return null;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      stopTimers();
      setErrorMessage(null);
      setPhase("running");
      setElapsedMs(0);

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedMs(Date.now() - startedAt);
      }, 250);

      startLiveAgentProgress();

      try {
        const data = await planTrip({
          message: cleanPrompt,
          signal: controller.signal,
        });

        stopTimers();
        const nowIso = new Date().toISOString();
        const status: SavedTrip["status"] = !data.guardrail_allowed
          ? "blocked"
          : data.requires_approval
            ? "awaiting_review"
            : "finalized";

        const runLogs: ExecutionLogEntry[] = [
          {
            id: `log-1-${Date.now()}`,
            timestamp: new Date().toTimeString().slice(0, 8),
            agentId: "planner",
            level: data.guardrail_allowed ? "success" : "error",
            message: data.guardrail_allowed
              ? `Guardrail passed. Supervisor routed: ${(data.selected_agents || []).join(", ")}`
              : `Guardrail blocked request: ${data.guardrail_reason}`,
          },
        ];

        if (data.guardrail_allowed) {
          if (data.flight_results) {
            runLogs.push({
              id: `log-2-${Date.now()}`,
              timestamp: new Date().toTimeString().slice(0, 8),
              agentId: "flight",
              level: "success",
              message: "Flight Agent completed route & airline analysis.",
            });
          }
          if (data.hotel_results) {
            runLogs.push({
              id: `log-3-${Date.now()}`,
              timestamp: new Date().toTimeString().slice(0, 8),
              agentId: "hotel",
              level: "success",
              message: "Hotel Agent curated accommodation matches via Tavily MCP.",
            });
          }
          if (data.weather_results) {
            runLogs.push({
              id: `log-4-${Date.now()}`,
              timestamp: new Date().toTimeString().slice(0, 8),
              agentId: "research",
              level: "success",
              message: "Research Agent fetched weather & 5-day forecast via OpenWeather MCP.",
            });
          }
          if (data.budget_results) {
            runLogs.push({
              id: `log-5-${Date.now()}`,
              timestamp: new Date().toTimeString().slice(0, 8),
              agentId: "budget",
              level: "success",
              message: "Budget Agent finalized cost feasibility analysis.",
            });
          }
          runLogs.push({
            id: `log-6-${Date.now()}`,
            timestamp: new Date().toTimeString().slice(0, 8),
            agentId: "itinerary",
            level: data.requires_approval ? "warn" : "success",
            message: data.requires_approval
              ? `Draft itinerary ready (${data.llm_calls} LLM calls). Awaiting human review.`
              : "Itinerary finalized.",
          });
        }

        const newTrip: SavedTrip = {
          id: data.thread_id || `trip-${Date.now()}`,
          threadId: data.thread_id,
          title: deriveTripTitle(data, cleanPrompt),
          prompt: cleanPrompt,
          createdAt: nowIso,
          updatedAt: nowIso,
          status,
          isDemo: false,
          data,
          agentRunLog: runLogs,
        };

        setTrips((prev) => [newTrip, ...prev.filter((t) => t.id !== newTrip.id)]);
        setActiveTripId(newTrip.id);
        setAgentStatuses(statusesFromTrip(newTrip));
        setExecutionLogs(runLogs);
        setPhase(
          status === "blocked"
            ? "blocked"
            : status === "awaiting_review"
              ? "review"
              : "final"
        );
        return newTrip;
      } catch (err) {
        stopTimers();
        if (err instanceof DOMException && err.name === "AbortError") {
          setPhase("idle");
          return null;
        }
        const msg =
          err instanceof ApiError
            ? err.message
            : "Something went wrong while orchestrating the agents.";
        setErrorMessage(msg);
        setPhase("error");
        appendLog("system", "error", msg);
        setAgentStatuses((prev) => {
          const next = { ...prev };
          (Object.keys(next) as AgentId[]).forEach((k) => {
            if (next[k].status === "running" || next[k].status === "queued") {
              next[k] = { status: "error", summary: "Interrupted" };
            }
          });
          return next;
        });
        return null;
      }
    },
    [appendLog, startLiveAgentProgress, stopTimers]
  );

  const submitApproval = useCallback(
    async (approved: boolean, feedback = ""): Promise<SavedTrip | null> => {
      if (!activeTrip) return null;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      stopTimers();
      setErrorMessage(null);
      setPhase("approving");
      setElapsedMs(0);

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedMs(Date.now() - startedAt);
      }, 250);

      appendLog(
        "itinerary",
        "info",
        approved
          ? "Approval submitted. Finalizer agent polishing itinerary..."
          : `Revision requested: "${feedback.trim()}"`
      );

      setAgentStatuses((prev) => ({
        ...prev,
        itinerary: { status: "running", summary: "Finalizing travel plan" },
      }));

      try {
        const data = await approveTrip({
          threadId: activeTrip.threadId,
          approved,
          feedback,
          signal: controller.signal,
        });

        stopTimers();
        const finalLog: ExecutionLogEntry = {
          id: `log-final-${Date.now()}`,
          timestamp: new Date().toTimeString().slice(0, 8),
          agentId: "itinerary",
          level: "success",
          message: approved
            ? "Plan approved and finalized."
            : "Revision applied and final plan generated.",
        };

        const updatedTrip: SavedTrip = {
          ...activeTrip,
          updatedAt: new Date().toISOString(),
          status: "finalized",
          data: { ...activeTrip.data, ...data },
          agentRunLog: [...activeTrip.agentRunLog, finalLog],
        };

        setTrips((prev) =>
          prev.map((t) => (t.id === updatedTrip.id ? updatedTrip : t))
        );
        setAgentStatuses(statusesFromTrip(updatedTrip));
        setExecutionLogs(updatedTrip.agentRunLog);
        setPhase("final");
        return updatedTrip;
      } catch (err) {
        stopTimers();
        if (err instanceof DOMException && err.name === "AbortError") {
          setPhase("review");
          return null;
        }
        const msg =
          err instanceof ApiError
            ? err.message
            : "Could not finalize approval. Check backend status.";
        setErrorMessage(msg);
        setPhase("review");
        appendLog("system", "error", msg);
        setAgentStatuses(statusesFromTrip(activeTrip));
        return null;
      }
    },
    [activeTrip, appendLog, stopTimers]
  );

  const clearError = useCallback(() => setErrorMessage(null), []);
  const resetActive = useCallback(() => {
    setPhase("idle");
    setErrorMessage(null);
    setAgentStatuses(createIdleStatuses());
    setExecutionLogs([]);
  }, []);

  return (
    <TripContext.Provider
      value={{
        trips,
        activeTrip,
        phase,
        agentStatuses,
        executionLogs,
        elapsedMs,
        errorMessage,
        apiHealth,
        healthChecking,
        refreshHealth,
        selectTrip,
        deleteTrip,
        runPlan,
        submitApproval,
        cancelRun,
        clearError,
        resetActive,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrips() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error("useTrips must be used inside TripProvider");
  return ctx;
}
