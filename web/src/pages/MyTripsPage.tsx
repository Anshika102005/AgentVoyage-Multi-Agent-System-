import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Briefcase,
  Cpu,
  Map as MapIcon,
  PieChart,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useTrips } from "@/context/TripContext";
import type { TripStatus } from "@/types/travel";

const FILTERS: Array<{ label: string; value: "all" | TripStatus }> = [
  { label: "All Trips", value: "all" },
  { label: "Finalized", value: "finalized" },
  { label: "Awaiting Review", value: "awaiting_review" },
  { label: "Blocked", value: "blocked" },
];

export function MyTripsPage() {
  const { trips, activeTrip, selectTrip, deleteTrip } = useTrips();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | TripStatus>("all");
  const navigate = useNavigate();

  const filtered = trips.filter((trip) => {
    const matchesStatus = filter === "all" || trip.status === filter;
    const q = search.trim().toLowerCase();
    const matchesText =
      !q ||
      trip.title.toLowerCase().includes(q) ||
      trip.prompt.toLowerCase().includes(q) ||
      (trip.data.trip_constraints?.destination || "").toLowerCase().includes(q);
    return matchesStatus && matchesText;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] py-8">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Saved Journeys
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              My Trips
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Reopen LangGraph threads, review drafts awaiting approval, or inspect agent telemetry.
            </p>
          </div>
          <Button asChild>
            <Link to="/planner">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New AI Trip
            </Link>
          </Button>
        </div>

        {/* Search + Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="trips-search" className="sr-only">
              Search saved trips
            </label>
            <Input
              id="trips-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destination or brief..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  filter === f.value
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Trips Grid */}
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-14 text-center">
              <Briefcase className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
                No matching trips
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your filter or create a new trip brief.
              </p>
              <Button className="mt-5" asChild>
                <Link to="/planner">Plan a Trip</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((trip) => {
              const isActive = activeTrip?.id === trip.id;
              return (
                <Card
                  key={trip.id}
                  className={`flex flex-col justify-between transition-shadow hover:shadow-md ${
                    isActive ? "border-indigo-400 ring-2 ring-indigo-500/15" : ""
                  }`}
                >
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            trip.status === "finalized"
                              ? "success"
                              : trip.status === "awaiting_review"
                                ? "warning"
                                : "destructive"
                          }
                        >
                          {trip.status === "finalized"
                            ? "Finalized"
                            : trip.status === "awaiting_review"
                              ? "Awaiting Review"
                              : "Blocked"}
                        </Badge>
                        {trip.isDemo && <Badge variant="secondary">Sample</Badge>}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteTrip(trip.id)}
                        aria-label={`Delete ${trip.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-950">
                        {trip.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {trip.prompt}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {trip.data.trip_constraints?.origin && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          From {trip.data.trip_constraints.origin}
                        </span>
                      )}
                      {trip.data.trip_constraints?.budget && (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                          {trip.data.trip_constraints.budget}
                        </span>
                      )}
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
                        {trip.data.selected_agents?.length ?? 0} agents
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          selectTrip(trip.id);
                          navigate(`/trips/${trip.id}`);
                        }}
                      >
                        <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Open Plan
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          selectTrip(trip.id);
                          navigate("/budget");
                        }}
                      >
                        <PieChart className="h-3.5 w-3.5" aria-hidden="true" />
                        Budget
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          selectTrip(trip.id);
                          navigate("/orchestrator");
                        }}
                      >
                        <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                        AI Trace
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          navigate("/planner", {
                            state: { initialPrompt: trip.prompt, autoRun: false },
                          });
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Clone
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
