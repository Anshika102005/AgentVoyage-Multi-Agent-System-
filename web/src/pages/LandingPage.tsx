import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  CalendarRange,
  CheckCircle2,
  Cpu,
  Globe,
  Hotel,
  MapPin,
  Plane,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTrips } from "@/context/TripContext";
import { DESTINATION_PRESETS } from "@/lib/demoTrips";

const CREW_PREVIEW = [
  { name: "Planner", role: "Guardrail & Routing", icon: BrainCircuit, tag: "LangGraph" },
  { name: "Research", role: "Weather & Forecast", icon: Globe, tag: "OpenWeather MCP" },
  { name: "Flight", role: "Hubs & Airlines", icon: Plane, tag: "AviationStack MCP" },
  { name: "Hotel", role: "Neighborhood Stays", icon: Hotel, tag: "Tavily MCP" },
  { name: "Budget", role: "Feasibility & Risk", icon: Wallet, tag: "Groq Analyst" },
  { name: "Itinerary", role: "Draft & HITL Review", icon: CalendarRange, tag: "Human Gate" },
];

export function LandingPage() {
  const [heroPrompt, setHeroPrompt] = useState("");
  const navigate = useNavigate();
  const { runPlan, trips } = useTrips();

  const handleLaunch = (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) {
      navigate("/planner");
      return;
    }
    navigate("/planner", { state: { initialPrompt: clean, autoRun: true } });
  };

  const handlePresetClick = (promptText: string) => {
    navigate("/planner", { state: { initialPrompt: promptText, autoRun: false } });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] text-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-50/70 via-violet-50/30 to-transparent"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
          {/* Left Hero Copy + Quick Composer */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>6-Agent LangGraph Studio · Live MCP Integrations</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.08]">
              Plan smarter trips with a coordinated{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                AI travel crew
              </span>
              .
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              One brief activates six specialist agents—validating your goal, checking live
              flights, curating stays, pulling 5-day forecasts, modeling your budget, and
              pausing for your approval before finalizing.
            </p>

            {/* Quick Brief Launcher */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLaunch(heroPrompt);
              }}
              className="rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20"
            >
              <label htmlFor="hero-trip-prompt" className="sr-only">
                Describe your trip
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <MapPin className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                  <input
                    id="hero-trip-prompt"
                    type="text"
                    value={heroPrompt}
                    onChange={(e) => setHeroPrompt(e.target.value)}
                    placeholder="e.g., 7 days in Tokyo from Delhi, mid-range hotels, under $1,800..."
                    className="h-11 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="shrink-0">
                  <span>Plan with AI Crew</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Input guardrail checked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Human-in-the-loop review
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-violet-600" aria-hidden="true" />
                Tavily · AviationStack · OpenWeather MCP
              </span>
            </div>
          </motion.div>

          {/* Right Hybrid Dark Navy/Purple AI Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border border-violet-500/25 bg-[#0a0f22] p-5 text-slate-100 shadow-2xl shadow-indigo-950/25">
              <div className="flex items-center justify-between border-b border-violet-500/20 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className="font-display text-sm font-semibold text-white">
                    Orchestration Pipeline
                  </span>
                </div>
                <Link
                  to="/orchestrator"
                  className="font-mono text-xs text-violet-300 hover:text-violet-200 underline underline-offset-4"
                >
                  Open Studio →
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {CREW_PREVIEW.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-[#111834]/90 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-300">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">
                            0{idx + 1} · {item.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">{item.role}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-violet-300">
                        {item.tag}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/30 px-3.5 py-2.5 text-xs">
                <span className="text-slate-300">
                  Saved journeys in workspace:{" "}
                  <strong className="text-white">{trips.length}</strong>
                </span>
                <Link
                  to="/results"
                  className="font-medium text-violet-300 hover:text-white"
                >
                  Inspect Active Plan →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Curated Destination Spotlights */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Start in one click
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
              Curated multi-agent briefs
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link to="/trips">View My Trips ({trips.length})</Link>
            </Button>
            <Button variant="default" asChild>
              <Link to="/planner">Open Full Planner</Link>
            </Button>
          </div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DESTINATION_PRESETS.map((preset) => (
            <Card
              key={preset.id}
              className="group flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`relative h-28 bg-gradient-to-br ${preset.gradient} p-4 text-white`}
              >
                <Badge className="border-white/25 bg-white/15 text-white backdrop-blur-sm">
                  {preset.tag}
                </Badge>
                <h3 className="mt-3 font-display text-lg font-bold leading-snug">
                  {preset.title}
                </h3>
              </div>
              <CardContent className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">{preset.subtitle}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-slate-700">{preset.prompt}</p>
                </div>
                <div className="mt-4 flex items-center gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => handlePresetClick(preset.prompt)}
                  >
                    Customize
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      void runPlan(preset.prompt);
                      navigate("/planner");
                    }}
                  >
                    Run Live
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
