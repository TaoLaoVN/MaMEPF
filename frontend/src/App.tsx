import { useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { assertAllowed } from "./lib/license.ts";
import { OFFLINE } from "./lib/offline.ts";

import CalculatorPage from "./components/CalculatorPage.tsx";
import Layout from "./components/Layout.tsx";
import About from "./pages/About.tsx";
import CableSizing from "./pages/calculators/CableSizing.tsx";
import CoolingLoad from "./pages/calculators/CoolingLoad.tsx";
import VietnamElectrical from "./pages/calculators/VietnamElectrical.tsx";
import Home from "./pages/Home.tsx";
import Modules from "./pages/Modules.tsx";
import NotFound from "./pages/NotFound.tsx";
import BatchSchedule from "./pages/tools/BatchSchedule.tsx";
import Compliance from "./pages/tools/Compliance.tsx";
import Projects from "./pages/tools/Projects.tsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function LicenseGate({ children }: { children: ReactNode }) {
  useEffect(() => {
    void assertAllowed();
  }, []);
  return children;
}

export default function App() {
  return (
    <LicenseGate>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/modules" element={<Modules />} />
          <Route path="/about" element={<About />} />
          <Route path="/calc/cable-sizing" element={<CableSizing />} />
          <Route path="/calc/vietnam-electrical" element={<VietnamElectrical />} />
          <Route path="/calc/cooling-load" element={<CoolingLoad />} />
          <Route path="/calc/:slug" element={<CalculatorPage />} />
          {!OFFLINE && (
            <>
              <Route path="/tools/compliance" element={<Compliance />} />
              <Route path="/tools/cable-schedule" element={<BatchSchedule />} />
              <Route path="/tools/projects" element={<Projects />} />
            </>
          )}
          {OFFLINE && <Route path="/tools/*" element={<Navigate to="/modules" replace />} />}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </LicenseGate>
  );
}
