import { motion } from "framer-motion";
import type { CoreFairnessMetrics, FairnessReport } from "@nyaya/shared-types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { cn, colorForDI, formatDI, formatPct } from "@/lib/utils";
import { NumberTicker } from "./magic/number-ticker";

interface Props {
  report: FairnessReport;
}

export function Scorecard({ report }: Props) {
  const entries = Object.entries(report.perAttribute);
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {entries.map(([attr, m], i) => (
        <motion.div
          key={attr}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
        >
          <MetricCard attribute={attr} metrics={m} />
        </motion.div>
      ))}
    </div>
  );
}

function MetricCard({ attribute, metrics }: { attribute: string; metrics: CoreFairnessMetrics }) {
  const color = colorForDI(metrics.disparateImpact);
  const verdict =
    metrics.disparateImpact >= 0.95 ? "Fair" : metrics.disparateImpact >= 0.8 ? "Borderline" : "Biased";
  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-20 blur-3xl"
        style={{ background: color }}
      />
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="capitalize">{attribute}</span>
          <span
            className="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
            style={{ color, borderColor: color }}
          >
            {verdict}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle">Disparate Impact</div>
          <div className="flex items-baseline gap-2">
            <div className="font-display text-5xl" style={{ color }}>
              <NumberTicker value={metrics.disparateImpact} decimals={2} />
            </div>
            <div className="text-xs text-fg-muted">ideal 1.0 · 80% rule = 0.80</div>
          </div>
        </div>
        <DiBar di={metrics.disparateImpact} />
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Stat label="SPD" value={formatDI(metrics.statisticalParityDifference)} />
          <Stat label="Sample (priv/unpriv)" value={`${metrics.sampleSize.privileged.toLocaleString()} / ${metrics.sampleSize.unprivileged.toLocaleString()}`} />
          <Stat label="Base rate (priv)" value={formatPct(metrics.baseRatePrivileged)} />
          <Stat label="Base rate (unpriv)" value={formatPct(metrics.baseRateUnprivileged)} />
          {metrics.equalizedOddsDifference !== undefined && (
            <Stat label="Equalized Odds Δ" value={formatDI(metrics.equalizedOddsDifference)} />
          )}
          {metrics.theilIndex !== undefined && (
            <Stat label="Theil Index" value={formatDI(metrics.theilIndex)} />
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-fg-subtle">{label}</dt>
      <dd className="font-mono tabular-nums text-fg">{value}</dd>
    </div>
  );
}

function DiBar({ di }: { di: number }) {
  const clamped = Math.max(0, Math.min(1.5, di));
  const pct = (clamped / 1.5) * 100;
  return (
    <div className="relative h-2 w-full rounded-full bg-border">
      <div
        className="absolute inset-y-0 left-[53.3%] w-px bg-fg-subtle"
        aria-label="Parity line"
      />
      <motion.div
        className="h-full rounded-full"
        style={{ background: colorForDI(di), width: `${pct}%` }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function IntersectionalHeatmap({ report }: Props) {
  if (!report.intersectional) return null;
  const { axes, cells } = report.intersectional;
  const ax0 = axes[0];
  const ax1 = axes[1];
  if (!ax0) return null;
  const xs = Array.from(new Set(cells.map((c) => String(c.groups[ax0])))).sort();
  const ys = ax1 ? Array.from(new Set(cells.map((c) => String(c.groups[ax1])))).sort() : [""];
  const lookup = new Map(cells.map((c) => [`${c.groups[ax0]}|${ax1 ? c.groups[ax1] : ""}`, c]));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Intersectional disparity · {axes.join(" × ")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr>
                <th className="p-2 text-left text-xs text-fg-subtle">{axes[1] ?? ""} ↓ / {axes[0]} →</th>
                {xs.map((x) => (
                  <th key={x} className="p-2 text-xs font-medium text-fg-muted">{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ys.map((y) => (
                <tr key={y}>
                  <td className="p-2 text-xs text-fg-muted">{y || "—"}</td>
                  {xs.map((x) => {
                    const c = lookup.get(`${x}|${y}`);
                    if (!c) return <td key={x} className="p-2" />;
                    const color = colorForDI(c.disparateImpactVsReference);
                    return (
                      <td key={x} className="p-1">
                        <div
                          className={cn(
                            "rounded-md p-2 text-center text-xs font-mono tabular-nums",
                            "transition-transform hover:scale-[1.04]",
                          )}
                          style={{ background: `${color}30`, color, border: `1px solid ${color}60` }}
                          title={`n=${c.sampleSize.toLocaleString()} · rate=${formatPct(c.positiveRate)}`}
                        >
                          {formatDI(c.disparateImpactVsReference)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
