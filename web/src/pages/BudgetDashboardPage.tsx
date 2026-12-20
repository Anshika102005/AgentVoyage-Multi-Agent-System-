import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  CheckCircle2,
  Sliders,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useTrips } from "@/context/TripContext";
import { extractBudgetAnalytics, formatCurrency } from "@/lib/tripParser";

export function BudgetDashboardPage() {
  const { trips, activeTrip, selectTrip } = useTrips();
  const [hotelMultiplier, setHotelMultiplier] = useState(100);
  const [foodMultiplier, setFoodMultiplier] = useState(100);
  const [bufferPct, setBufferPct] = useState(8);

  const baseAnalytics = useMemo(() => {
    if (!activeTrip) {
      return {
        totalBudget: 1600,
        currency: "USD",
        categories: [],
        dailyCurve: [],
      };
    }
    return extractBudgetAnalytics(activeTrip.data, activeTrip.prompt);
  }, [activeTrip]);

  const simulatedCategories = useMemo(() => {
    return baseAnalytics.categories.map((cat) => {
      let factor = 1;
      if (cat.name === "Hotels") factor = hotelMultiplier / 100;
      else if (cat.name === "Food & Dining") factor = foodMultiplier / 100;
      else if (cat.name === "Buffer & Visa") factor = bufferPct / 7;
      return {
        ...cat,
        estimated: Math.round(cat.estimated * factor),
      };
    });
  }, [baseAnalytics.categories, bufferPct, foodMultiplier, hotelMultiplier]);

  const simulatedTotal = simulatedCategories.reduce((acc, c) => acc + c.estimated, 0);
  const utilizationPct = Math.min(
    Math.round((simulatedTotal / Math.max(baseAnalytics.totalBudget, 1)) * 100),
    130
  );
  const remaining = baseAnalytics.totalBudget - simulatedTotal;
  const isOverBudget = remaining < 0;

  if (!activeTrip) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Wallet className="mx-auto h-10 w-10 text-indigo-600" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          No budget data yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Plan a trip first to analyze category costs, daily spend trajectory, and affordability.
        </p>
        <Button className="mt-6" asChild>
          <Link to="/planner">Launch Trip Planner</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] py-8">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Budget Analytics
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {activeTrip.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="budget-trip-select" className="sr-only">
              Select trip
            </label>
            <select
              id="budget-trip-select"
              value={activeTrip.id}
              onChange={(e) => selectTrip(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <Button variant="outline" size="sm" asChild>
              <Link to="/results">
                Trip Results
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">Target Ceiling</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-950">
                {formatCurrency(baseAnalytics.totalBudget, baseAnalytics.currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">From trip brief constraints</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">Simulated Estimate</p>
              <p className="mt-1 font-display text-2xl font-bold text-indigo-700">
                {formatCurrency(simulatedTotal, baseAnalytics.currency)}
              </p>
              <div className="mt-2">
                <Progress
                  value={Math.min(utilizationPct, 100)}
                  indicatorClassName={isOverBudget ? "bg-rose-600" : "bg-indigo-600"}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">Projected Margin</p>
              <p
                className={`mt-1 font-display text-2xl font-bold ${
                  isOverBudget ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                {isOverBudget ? "-" : "+"}
                {formatCurrency(Math.abs(remaining), baseAnalytics.currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {utilizationPct}% of budget utilized
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">Feasibility Status</p>
              <div className="mt-2">
                <Badge variant={isOverBudget ? "destructive" : "success"}>
                  {isOverBudget ? (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isOverBudget ? "Over Target Ceiling" : "Feasible Within Budget"}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Adjust sliders below to stress-test costs
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Donut Allocation */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Category Cost Allocation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={simulatedCategories}
                      dataKey="estimated"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {simulatedCategories.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) =>
                        formatCurrency(Number(val ?? 0), baseAnalytics.currency)
                      }
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {simulatedCategories.map((c) => (
                  <div key={c.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <span className="flex items-center gap-1.5 text-slate-700 truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      {c.name}
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatCurrency(c.estimated, baseAnalytics.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Estimated vs Target Bar Chart */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Estimated vs. Target Spend by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={simulatedCategories} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                    <Tooltip
                      formatter={(val) =>
                        formatCurrency(Number(val ?? 0), baseAnalytics.currency)
                      }
                    />
                    <Bar dataKey="estimated" name="Estimated" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="target" name="Target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Daily Spend Curve + Interactive Simulator + AI Budget Analyst */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  What-If Budget Simulator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
                    <label htmlFor="sim-hotel">Hotel Tier Adjustment</label>
                    <span className="font-mono">{hotelMultiplier}%</span>
                  </div>
                  <input
                    id="sim-hotel"
                    type="range"
                    min={70}
                    max={140}
                    value={hotelMultiplier}
                    onChange={(e) => setHotelMultiplier(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
                    <label htmlFor="sim-food">Dining & Experiences</label>
                    <span className="font-mono">{foodMultiplier}%</span>
                  </div>
                  <input
                    id="sim-food"
                    type="range"
                    min={75}
                    max={135}
                    value={foodMultiplier}
                    onChange={(e) => setFoodMultiplier(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
                    <label htmlFor="sim-buffer">Contingency Buffer</label>
                    <span className="font-mono">{bufferPct}%</span>
                  </div>
                  <input
                    id="sim-buffer"
                    type="range"
                    min={5}
                    max={20}
                    value={bufferPct}
                    onChange={(e) => setBufferPct(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Daily Ground Spend Trajectory</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={baseAnalytics.dailyCurve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#475569" }} />
                      <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                      <Tooltip
                        formatter={(val) =>
                          formatCurrency(Number(val ?? 0), baseAnalytics.currency)
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey="planned"
                        name="Daily Spend"
                        stroke="#7c3aed"
                        fill="#8b5cf6"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Budget Agent Analysis Report</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[540px] overflow-y-auto">
              <MarkdownView
                content={
                  activeTrip.data.budget_results ||
                  "The Budget Agent was not selected for this brief. Run a brief mentioning budget or cost to generate a detailed feasibility breakdown."
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
