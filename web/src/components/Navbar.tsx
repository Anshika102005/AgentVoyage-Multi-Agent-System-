import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Briefcase,
  Compass,
  Cpu,
  Map as MapIcon,
  Menu,
  PieChart,
  Sparkles,
  X,
} from "lucide-react";
import { useTrips } from "@/context/TripContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Compass, end: true },
  { to: "/planner", label: "Trip Planner", icon: Sparkles },
  { to: "/orchestrator", label: "AI Orchestrator", icon: Cpu },
  { to: "/results", label: "Trip Results", icon: MapIcon },
  { to: "/budget", label: "Budget", icon: PieChart },
  { to: "/trips", label: "My Trips", icon: Briefcase },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { apiHealth, healthChecking, refreshHealth, trips } = useTrips();

  const isDarkSurface = pathname.startsWith("/orchestrator");
  const awaitingCount = trips.filter((t) => t.status === "awaiting_review").length;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200",
        isDarkSurface
          ? "border-violet-500/20 bg-[#070a14]/90 text-slate-100"
          : "border-slate-200/80 bg-white/90 text-slate-900"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <NavLink
          to="/"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
        >
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm",
              isDarkSurface
                ? "border-violet-400/30 bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
                : "border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-600 text-white"
            )}
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight leading-none">
              AgentVoyage
            </span>
            <span
              className={cn(
                "text-[11px] font-medium tracking-wide mt-0.5",
                isDarkSurface ? "text-violet-300/80" : "text-slate-500"
              )}
            >
              Multi-Agent Travel Studio
            </span>
          </span>
        </NavLink>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                    isDarkSurface
                      ? isActive
                        ? "bg-violet-600/25 text-white border border-violet-500/40"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                      : isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {item.to === "/trips" && awaitingCount > 0 && (
                  <span
                    className={cn(
                      "ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-semibold",
                      isDarkSurface
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-amber-100 text-amber-800"
                    )}
                  >
                    {awaitingCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Right API status + Mobile toggle */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refreshHealth()}
            title="Click to re-check FastAPI backend status"
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              isDarkSurface
                ? "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-violet-500/40"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                healthChecking
                  ? "bg-amber-400 animate-pulse"
                  : apiHealth
                    ? "bg-emerald-500"
                    : "bg-rose-500"
              )}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">
              {healthChecking
                ? "Checking API"
                : apiHealth
                  ? "LangGraph API Online"
                  : "API Offline"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-lg border md:hidden",
              isDarkSurface
                ? "border-slate-700 text-slate-200 hover:bg-white/10"
                : "border-slate-200 text-slate-700 hover:bg-slate-100"
            )}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className={cn(
            "border-t px-4 py-3 md:hidden",
            isDarkSurface
              ? "border-violet-500/20 bg-[#0a0e1d]"
              : "border-slate-200 bg-white"
          )}
        >
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isDarkSurface
                        ? isActive
                          ? "bg-violet-600/25 text-white"
                          : "text-slate-300 hover:bg-white/5"
                        : isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-600 hover:bg-slate-100"
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
