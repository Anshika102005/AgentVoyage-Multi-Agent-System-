import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { TripProvider } from "@/context/TripContext";
import { BudgetDashboardPage } from "@/pages/BudgetDashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { MyTripsPage } from "@/pages/MyTripsPage";
import { OrchestratorPage } from "@/pages/OrchestratorPage";
import { TripPlannerPage } from "@/pages/TripPlannerPage";
import { TripResultsPage } from "@/pages/TripResultsPage";

export function App() {
  return (
    <TripProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/planner" element={<TripPlannerPage />} />
              <Route path="/orchestrator" element={<OrchestratorPage />} />
              <Route path="/results" element={<TripResultsPage />} />
              <Route path="/budget" element={<BudgetDashboardPage />} />
              <Route path="/trips" element={<MyTripsPage />} />
              <Route path="/trips/:tripId" element={<TripResultsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </TripProvider>
  );
}

export default App;
