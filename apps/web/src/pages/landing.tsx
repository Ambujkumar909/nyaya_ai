import { motion } from "framer-motion";
import { ArrowRight, Shield, Users, Globe2, Sparkles, CheckCircle2, ScanSearch } from "lucide-react";
import { Link } from "react-router-dom";
import { ShimmerButton } from "@/components/magic/shimmer-button";
import { Particles } from "@/components/magic/particles";
import { NumberTicker } from "@/components/magic/number-ticker";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <main className="relative">
      <Hero />
      <TrustStrip />
      <Features />
      <IndianLayer />
      <ClosingCTA />
      <Footer />
    </main>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <Particles className="absolute inset-0 h-full w-full" density={60} />
      <div className="relative mx-auto max-w-7xl px-6 pt-24 pb-20 md:pt-36 md:pb-28">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-bg-elevated/60 px-3 py-1 text-xs text-fg-muted backdrop-blur-md"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Google Solution Challenge 2026 · built on Gemini 2.5 + Firebase
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 max-w-4xl font-display text-6xl leading-[1.02] tracking-tight md:text-8xl"
        >
          Fairness that <span className="italic shimmer-text">understands India</span>.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.18 }}
          className="mt-6 max-w-2xl text-lg text-fg-muted md:text-xl"
        >
          NyayaAI audits datasets and models for bias across caste, religion, pincode proxies, and language —
          categories Western tooling ignores. Deterministic math in Python. Plain-English explanations in Hindi, Tamil, Bengali, English.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.26 }}
          className="mt-10 flex flex-wrap items-center gap-4"
        >
          <Link to="/audits/new">
            <ShimmerButton>
              Run your first audit <ArrowRight className="h-4 w-4" />
            </ShimmerButton>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline" size="lg">
              View live demo
            </Button>
          </Link>
        </motion.div>

        <div className="mt-20 grid grid-cols-2 gap-6 md:grid-cols-4">
          <Stat label="Metrics computed" value={22} />
          <Stat label="Languages supported" value={4} />
          <Stat label="Median audit time" value={12} suffix="s" />
          <Stat label="Datasets benchmarked" value={50} suffix="+" />
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, suffix = "" }: { label: string; value: number; suffix?: string }) {
  return (
    <Card className="bg-bg-elevated/50">
      <div className="font-display text-4xl text-primary">
        <NumberTicker value={value} suffix={suffix} />
      </div>
      <div className="mt-1 text-xs uppercase tracking-wider text-fg-subtle">{label}</div>
    </Card>
  );
}

function TrustStrip() {
  const items = [
    "Firebase Auth",
    "Firestore",
    "Gemini 2.5 Pro",
    "LangGraph",
    "AIF360",
    "Fairlearn",
    "Vite + React",
  ];
  return (
    <section className="border-y border-border bg-bg-elevated/40">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 py-6 text-sm text-fg-subtle">
        {items.map((t) => (
          <span key={t} className="font-mono">{t}</span>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const feats = [
    {
      icon: ScanSearch,
      title: "Dataset Auditor",
      body: "Upload a CSV. We auto-detect caste, religion, pincode-as-proxy. You get a scorecard with an intersectional heatmap you can feel in your gut.",
    },
    {
      icon: Shield,
      title: "Model Auditor",
      body: "Probe any REST endpoint. Generate synthetic Indian-demographic test populations. Surface counterfactual pairs — identical profile, different outcome.",
    },
    {
      icon: Sparkles,
      title: "Mitigation Copilot",
      body: "Gemini 2.5 Pro explains root cause in plain English. Ranks three strategies. Ships a pre-filled Python notebook you can run today.",
    },
  ];
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="font-display text-5xl md:text-6xl"
      >
        Three products. <span className="italic text-primary">One loop.</span>
      </motion.h2>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {feats.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card className="h-full">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-bg-overlay text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-6 font-display text-2xl">{f.title}</h3>
              <p className="mt-2 text-fg-muted">{f.body}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function IndianLayer() {
  const rows = [
    { k: "Caste-stratified intersectional DI", v: "gender × caste × religion — surfaces the worst-off cell, not just marginal groups" },
    { k: "Pincode proxy detection", v: "Normalized mutual information between PIN zone and protected attributes; conservative 0.15 threshold" },
    { k: "Language-conditional disparity", v: "Is DI different for Hindi vs Tamil vs Bengali speakers? Often yes." },
    { k: "Multilingual explanation", v: "Executive summary rendered in Devanagari, Tamil script, Bengali — technical terms preserved in English" },
  ];
  return (
    <section className="relative overflow-hidden border-y border-border bg-obsidian-mist py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-12 md:grid-cols-2 md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-bg-elevated/70 px-3 py-1 text-xs text-fg-muted">
              <Users className="h-3.5 w-3.5 text-accent" />
              The Indian layer
            </div>
            <h2 className="mt-6 font-display text-5xl md:text-6xl">
              Not another <span className="italic">American</span> fairness library.
            </h2>
            <p className="mt-6 text-lg text-fg-muted">
              Most tools ship with gender and race. We ship with caste, religion, pincode-as-proxy,
              and a language-conditional lens — on top of AIF360 and Fairlearn, not instead of them.
            </p>
          </div>
          <div className="space-y-3">
            {rows.map((r, i) => (
              <motion.div
                key={r.k}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
              >
                <Card className="border-border-strong">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-accent" />
                    <div>
                      <div className="font-semibold text-fg">{r.k}</div>
                      <div className="mt-1 text-sm text-fg-muted">{r.v}</div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingCTA() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-28 text-center">
      <Globe2 className="mx-auto h-10 w-10 text-primary" />
      <h2 className="mt-6 font-display text-5xl md:text-7xl leading-[1.05]">
        Audit what you ship. <span className="italic text-primary">Before it ships you.</span>
      </h2>
      <p className="mx-auto mt-6 max-w-2xl text-fg-muted">
        60 seconds to your first scorecard. No credit card. No Python setup. Bring a CSV.
      </p>
      <div className="mt-10 inline-flex">
        <Link to="/audits/new">
          <ShimmerButton>Start auditing — free <ArrowRight className="h-4 w-4" /></ShimmerButton>
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-bg-elevated/40">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-fg-subtle md:flex-row">
        <div>© {new Date().getFullYear()} NyayaAI · Apache-2.0</div>
        <div className="flex items-center gap-4">
          <a href="https://github.com/Ambujkumar909/nyaya_ai" className="hover:text-primary">GitHub</a>
          <a href="/docs" className="hover:text-primary">Docs</a>
          <span className="font-mono text-xs">built for Google Solution Challenge 2026</span>
        </div>
      </div>
    </footer>
  );
}
