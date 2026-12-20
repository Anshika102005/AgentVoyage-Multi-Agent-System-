import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Check,
  CloudSun,
  Compass,
  Copy,
  Cpu,
  Hotel,
  MapPin,
  PieChart,
  Plane,
  Printer,
  Wallet,
} from "lucide-react";
import { HitlApprovalPanel } from "@/components/HitlApprovalPanel";
import { InteractiveMap } from "@/components/InteractiveMap";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTrips } from "@/context/TripContext";
import { parseDailyItinerary, resolveDestinationGeo } from "@/lib/tripParser";
import type { MapStop } from "@/types/travel";

export function TripResultsPage() {
  const { tripId } = useParams();
  const { trips, activeTrip, selectTrip, submitApproval, phase } = useTrips();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [activeStop, setActiveStop] = useState<MapStop | null>(null);
  const [viewMode, setViewMode] = useState<"days" | "full">("days");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (tripId && tripId !== activeTrip?.id) {
      selectTrip(tripId);
    }
  }, [tripId, activeTrip?.id, selectTrip]);

  if (!activeTrip) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Compass className="mx-auto h-10 w-10 text-indigo-600" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          No trip selected yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Launch a trip brief in the AI Trip Planner to explore interactive maps and daily itineraries.
        </p>
        <Button className="mt-6" asChild>
          <Link to="/planner">Open AI Trip Planner</Link>
        </Button>
      </div>
    );
  }

  const d = activeTrip.data;
  const fullMarkdown = d.answer || d.itinerary || "";
  const parsedDays = parseDailyItinerary(fullMarkdown);
  const geo = resolveDestinationGeo(d, activeTrip.prompt);
  const dayNumbers = Array.from(
    new Set(geo.stops.filter((s) => s.day !== undefined).map((s) => s.day as number))
  );

  const handleCopy = async () => {
    if (!fullMarkdown) return;
    await navigator.clipboard.writeText(fullMarkdown).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] py-8">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={activeTrip.status === "finalized" ? "success" : activeTrip.status === "awaiting_review" ? "warning" : "destructive"}>
                {activeTrip.status === "finalized"
                  ? "Finalized Plan"
                  : activeTrip.status === "awaiting_review"
                    ? "Draft · Awaiting Review"
                    : "Guardrail Blocked"}
              </Badge>
              {d.trip_constraints?.origin && (
                <Badge variant="secondary">From {d.trip_constraints.origin}</Badge>
              )}
              {d.trip_constraints?.duration && (
                <Badge variant="secondary">{d.trip_constraints.duration}</Badge>
              )}
              {d.trip_constraints?.budget && (
                <Badge variant="default">Budget: {d.trip_constraints.budget}</Badge>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {activeTrip.title}
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-500">
              Thread {activeTrip.threadId} · {d.llm_calls} LLM calls
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="results-trip-switch" className="sr-only">
              Switch trip
            </label>
            <select
              id="results-trip-switch"
              value={activeTrip.id}
              onChange={(e) => {
                selectTrip(e.target.value);
                setSelectedDay(null);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>

            <Button type="button" variant="outline" size="sm" onClick={() => void handleCopy()}>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to="/budget">
                <PieChart className="h-3.5 w-3.5" />
                Budget
              </Link>
            </Button>
            <Button type="button" variant="ai" size="sm" asChild>
              <Link to="/orchestrator">
                <Cpu className="h-3.5 w-3.5" />
                AI Trace
              </Link>
            </Button>
          </div>
        </div>

        {/* HITL Approval Gate when paused */}
        {activeTrip.status === "awaiting_review" && (
          <HitlApprovalPanel
            approvalRequest={d.approval_request}
            busy={phase === "approving"}
            onApprove={async () => {
              await submitApproval(true);
            }}
            onRevise={async (feedback) => {
              await submitApproval(false, feedback);
            }}
          />
        )}

        {/* Interactive Map + Stops Sidebar */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Interactive Route Map · {geo.destinationName}
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selectedDay === null
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    All Stops
                  </button>
                  {dayNumbers.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        selectedDay === day
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Day {day}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <InteractiveMap
                center={geo.center}
                stops={geo.stops}
                selectedDay={selectedDay}
                onSelectStop={setActiveStop}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader className="pb-2">
              <CardTitle>Pinned Waypoints</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[410px] overflow-y-auto">
              {geo.stops.map((stop) => {
                const isSelected = activeStop?.id === stop.id;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => {
                      setActiveStop(stop);
                      if (stop.day) setSelectedDay(stop.day);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-indigo-400 bg-indigo-50/70"
                        : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {stop.label}
                      </span>
                      <Badge
                        variant={
                          stop.kind === "airport"
                            ? "default"
                            : stop.kind === "hotel"
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {stop.kind === "sight" ? `Day ${stop.day}` : stop.kind}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{stop.note}</p>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Daily Itinerary & Specialist Tabs */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Daily Itinerary
              </h2>
              {parsedDays.length > 0 && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("days")}
                    className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                      viewMode === "days" ? "bg-indigo-600 text-white" : "text-slate-600"
                    }`}
                  >
                    Day Cards ({parsedDays.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("full")}
                    className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                      viewMode === "full" ? "bg-indigo-600 text-white" : "text-slate-600"
                    }`}
                  >
                    Full Brief
                  </button>
                </div>
              )}
            </div>

            {viewMode === "days" && parsedDays.length > 0 ? (
              <div className="space-y-3">
                {parsedDays.map((day) => (
                  <Card
                    key={day.dayNumber}
                    className={
                      selectedDay === day.dayNumber
                        ? "border-indigo-400 ring-2 ring-indigo-500/15"
                        : ""
                    }
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 font-mono text-xs font-bold text-white">
                            D{day.dayNumber}
                          </span>
                          <CardTitle>{day.title}</CardTitle>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedDay(selectedDay === day.dayNumber ? null : day.dayNumber)
                          }
                          className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
                        >
                          {selectedDay === day.dayNumber ? "Show all pins" : "Focus map"}
                        </button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <MarkdownView content={day.content} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <MarkdownView content={fullMarkdown || "No itinerary text returned."} />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Specialist Agent Intelligence */}
          <div className="lg:col-span-5">
            <Card className="lg:sticky lg:top-20">
              <CardHeader className="pb-2">
                <CardTitle>Specialist Agent Reports</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="flights">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="flights">
                      <Plane className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Flights</span>
                    </TabsTrigger>
                    <TabsTrigger value="hotels">
                      <Hotel className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Hotels</span>
                    </TabsTrigger>
                    <TabsTrigger value="weather">
                      <CloudSun className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Weather</span>
                    </TabsTrigger>
                    <TabsTrigger value="budget">
                      <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Budget</span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="flights" className="max-h-[460px] overflow-y-auto pr-1">
                    <MarkdownView
                      content={d.flight_results || "Flight agent was skipped for this brief."}
                    />
                  </TabsContent>
                  <TabsContent value="hotels" className="max-h-[460px] overflow-y-auto pr-1">
                    <MarkdownView
                      content={d.hotel_results || "Hotel agent was skipped for this brief."}
                    />
                  </TabsContent>
                  <TabsContent value="weather" className="max-h-[460px] overflow-y-auto pr-1">
                    <MarkdownView
                      content={d.weather_results || "Weather agent was skipped for this brief."}
                    />
                  </TabsContent>
                  <TabsContent value="budget" className="max-h-[460px] overflow-y-auto pr-1">
                    <MarkdownView
                      content={d.budget_results || "Budget agent was skipped for this brief."}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
