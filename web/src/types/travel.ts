export type AgentId =
  | "planner"
  | "research"
  | "flight"
  | "hotel"
  | "budget"
  | "itinerary";

export type AgentStatus =
  | "idle"
  | "queued"
  | "running"
  | "completed"
  | "skipped"
  | "blocked"
  | "error";

export interface AgentMeta {
  id: AgentId;
  backendKey: string;
  name: string;
  role: string;
  mcpTool: string;
  transport: string;
  description: string;
}

export interface AgentRuntime {
  status: AgentStatus;
  durationMs?: number;
  summary?: string;
}

export interface TripConstraints {
  destination?: string;
  origin?: string;
  duration?: string;
  budget?: string;
  travel_style?: string;
  special_preferences?: string[];
}

export interface TravelApiResponse {
  success?: boolean;
  error?: string;
  thread_id: string;
  answer: string;
  requires_approval: boolean;
  approval_request: string;
  flight_results: string;
  hotel_results: string;
  weather_results: string;
  budget_results: string;
  itinerary: string;
  selected_agents: string[];
  trip_constraints: TripConstraints;
  supervisor_reasoning: string;
  guardrail_allowed: boolean;
  guardrail_reason: string;
  approved: boolean | null;
  human_feedback: string;
  llm_calls: number;
}

export type TripStatus = "awaiting_review" | "finalized" | "blocked" | "draft";

export interface SavedTrip {
  id: string;
  threadId: string;
  title: string;
  prompt: string;
  createdAt: string;
  updatedAt: string;
  status: TripStatus;
  isDemo?: boolean;
  data: TravelApiResponse;
  agentRunLog: ExecutionLogEntry[];
}

export interface ExecutionLogEntry {
  id: string;
  timestamp: string;
  agentId: AgentId | "system";
  level: "info" | "success" | "warn" | "error";
  message: string;
}

export interface ParsedDay {
  dayNumber: number;
  title: string;
  content: string;
  highlights: string[];
}

export interface MapStop {
  id: string;
  label: string;
  kind: "airport" | "hotel" | "sight";
  day?: number;
  lat: number;
  lng: number;
  note: string;
}

export interface BudgetCategory {
  name: string;
  estimated: number;
  target: number;
  color: string;
}
