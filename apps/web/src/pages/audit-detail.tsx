import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { api } from "@/lib/api";
import { Scorecard, IntersectionalHeatmap } from "@/components/scorecard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import type { Language } from "@nyaya/shared-types";

export default function AuditDetail() {
  const { workspaceId, auditId } = useParams<{ workspaceId: string; auditId: string }>();
  const qc = useQueryClient();
  const { data: audit } = useQuery({
    queryKey: ["audit", workspaceId, auditId],
    queryFn: () => api.getAudit(workspaceId!, auditId!),
    refetchInterval: (q) => (q.state.data?.status === "complete" || q.state.data?.status === "failed" ? false : 2500),
  });

  const confirmMut = useMutation({
    mutationFn: (confirmed: unknown[]) => api.confirmAttributes(workspaceId!, auditId!, confirmed),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["audit", workspaceId, auditId] }),
  });

  if (!audit) return <div className="mx-auto max-w-7xl px-6 py-12 text-fg-muted">Loading…</div>;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-end justify-between"
      >
        <div>
          <h1 className="font-display text-4xl md:text-5xl">{audit.title}</h1>
          <p className="mt-2 text-fg-muted">Audit {audit.id} · status <span className="text-primary">{audit.status.replace(/_/g, " ")}</span></p>
        </div>
      </motion.header>

      <div className="mt-10 space-y-8">
        <AnimatePresence mode="wait">
          {audit.status === "awaiting_confirmation" && audit.detectedAttributes && (
            <ConfirmAttributes
              detected={audit.detectedAttributes}
              onConfirm={(c) => confirmMut.mutate(c as unknown[])}
              pending={confirmMut.isPending}
            />
          )}
        </AnimatePresence>

        {audit.fairnessReport && <Scorecard report={audit.fairnessReport} />}
        {audit.fairnessReport?.intersectional && <IntersectionalHeatmap report={audit.fairnessReport} />}
        {audit.fairnessReport?.proxies && audit.fairnessReport.proxies.length > 0 && <ProxyList proxies={audit.fairnessReport.proxies} />}
        {audit.rootCause && <RootCause rc={audit.rootCause} />}
        {audit.multilingualReports && <Multilingual reports={audit.multilingualReports} />}
      </div>
    </div>
  );
}

function ConfirmAttributes({ detected, onConfirm, pending }: { detected: any[]; onConfirm: (c: unknown[]) => void; pending: boolean }) {
  const [selected, setSelected] = useState(() => new Set(detected.map((_, i) => i)));
  const toggle = (i: number) => setSelected((s) => {
    const n = new Set(s);
    n.has(i) ? n.delete(i) : n.add(i);
    return n;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Confirm protected attributes</CardTitle>
          <CardDescription>
            Gemini Flash-Lite proposed these. Nothing runs until you confirm — math stays off the table until a human signs off.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {detected.map((d, i) => (
            <label
              key={i}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-border-strong bg-bg-overlay p-4 transition-colors hover:border-primary/60"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(i)}
                  onChange={() => toggle(i)}
                  className="h-4 w-4 accent-[hsl(var(--primary))]"
                />
                <div>
                  <div className="font-mono text-fg">{d.column} · <span className="text-primary">{d.kind}</span></div>
                  <div className="text-xs text-fg-muted">{d.reasoning}</div>
                </div>
              </div>
              <span className="font-mono text-xs text-fg-subtle">conf {Math.round((d.confidence ?? 0) * 100)}%</span>
            </label>
          ))}
          <div className="pt-2 text-right">
            <Button
              variant="gradient"
              size="lg"
              disabled={pending || selected.size === 0}
              onClick={() => onConfirm(detected.filter((_, i) => selected.has(i)))}
            >
              <Check className="h-4 w-4" /> {pending ? "Confirming…" : "Confirm & run metrics"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function ProxyList({ proxies }: { proxies: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Proxy detection</CardTitle>
        <CardDescription>Features correlated with protected attributes (normalized mutual information)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {proxies.map((p, i) => (
          <div key={i} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
            <div>
              <span className="font-mono text-primary">{p.column}</span>
              <span className="mx-2 text-fg-subtle">→</span>
              <span className="text-fg-muted">proxy for {p.suspectedProxyFor}</span>
            </div>
            <span className="font-mono text-danger">NMI {p.normalizedMI.toFixed(3)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function RootCause({ rc }: { rc: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Root cause & mitigation</CardTitle>
        <CardDescription>Generated by Gemini 2.5 Pro · temperature 0.1 · grounded in the metrics above</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-fg">{rc.summary}</p>
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle mb-2">Likely causes</div>
          <ul className="list-disc space-y-1 pl-5 text-fg-muted">
            {rc.likelyCauses.map((c: string, i: number) => <li key={i}>{c}</li>)}
          </ul>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {rc.strategies.map((s: any) => (
            <Card key={s.rank} className="bg-bg-overlay">
              <div className="text-xs font-mono text-primary">#{s.rank} · {s.family}</div>
              <div className="mt-2 font-semibold text-fg">{s.title}</div>
              <p className="mt-2 text-sm text-fg-muted">{s.summary}</p>
              <div className="mt-3 text-xs text-fg-subtle">Tradeoff: {s.tradeoffs}</div>
              <div className="mt-1 text-xs text-accent">Expected: {s.expectedImpact}</div>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Multilingual({ reports }: { reports: Partial<Record<Language, any>> }) {
  const langs: Language[] = ["en", "hi", "ta", "bn"];
  const [active, setActive] = useState<Language>("en");
  const fontClass = { en: "", hi: "font-hindi", ta: "font-tamil", bn: "font-bengali" }[active];
  const r = reports[active];
  if (!r) return null;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Multilingual report</CardTitle>
          <div className="flex gap-1">
            {langs.map((l) => (
              <button
                key={l}
                onClick={() => setActive(l)}
                className={`rounded-md px-2 py-1 text-xs font-mono transition-colors ${active === l ? "bg-primary text-primary-fg" : "text-fg-muted hover:text-fg"}`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className={`space-y-4 ${fontClass}`}>
        <p className="text-fg">{r.executiveSummary}</p>
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle mb-2">Key findings</div>
          <ul className="list-disc space-y-1 pl-5 text-fg-muted">
            {r.keyFindings.map((k: string, i: number) => <li key={i}>{k}</li>)}
          </ul>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle mb-2">Recommendations</div>
          <ul className="list-disc space-y-1 pl-5 text-fg-muted">
            {r.recommendations.map((k: string, i: number) => <li key={i}>{k}</li>)}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
