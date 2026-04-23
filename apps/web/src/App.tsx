import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { Nav } from "./components/nav";

const Landing = lazy(() => import("./pages/landing"));
const Dashboard = lazy(() => import("./pages/dashboard"));
const NewAudit = lazy(() => import("./pages/new-audit"));
const AuditDetail = lazy(() => import("./pages/audit-detail"));
const SignIn = lazy(() => import("./pages/signin"));

const qc = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
});

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Nav />
        <Suspense fallback={<div className="mx-auto max-w-7xl px-6 py-12 text-fg-muted">Loading…</div>}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/audits/new" element={<NewAudit />} />
            <Route path="/audits/:workspaceId/:auditId" element={<AuditDetail />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
