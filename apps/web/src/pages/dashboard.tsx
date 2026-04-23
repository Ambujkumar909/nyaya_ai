import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user } = useAuth();
  const wsId = user?.uid ?? "demo";
  const { data, isLoading } = useQuery({
    queryKey: ["audits", wsId],
    queryFn: () => api.listAudits(wsId),
    enabled: !!user,
    staleTime: 10_000,
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-5xl italic">Your audits</h1>
          <p className="mt-2 text-fg-muted">Every audit is fully resumable — walk away, come back, pick up where you left off.</p>
        </div>
        <Link to="/audits/new">
          <Button variant="gradient" size="lg">
            <Plus className="h-4 w-4" /> New audit
          </Button>
        </Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        {data?.map((a, i) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.04 }}
          >
            <Link to={`/audits/${a.workspaceId}/${a.id}`}>
              <Card className="h-full transition-transform hover:scale-[1.01]">
                <CardHeader>
                  <CardTitle>{a.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono text-fg-muted">{a.module}</span>
                    <StatusPill status={a.status} />
                  </div>
                  <div className="mt-3 text-xs text-fg-subtle">{new Date(a.createdAt).toLocaleString()}</div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
        {data?.length === 0 && (
          <Card className="md:col-span-2 lg:col-span-3 text-center py-20">
            <div className="text-fg-muted">No audits yet. Upload your first dataset to begin.</div>
          </Card>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    complete: "text-accent border-accent",
    failed: "text-danger border-danger",
    awaiting_confirmation: "text-primary border-primary",
  };
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs ${map[status] ?? "text-fg-muted border-border-strong"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

function SkeletonCard() {
  return <Card className="animate-pulse h-32 bg-bg-elevated/40" />;
}
