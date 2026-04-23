import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { UploadDropzone } from "@/components/upload-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShimmerButton } from "@/components/magic/shimmer-button";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

export default function NewAudit() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [targetColumn, setTargetColumn] = useState("");
  const [positiveLabel, setPositiveLabel] = useState("1");

  const mut = useMutation({
    mutationFn: async () => {
      if (!file || !user) throw new Error("Missing file or auth");
      return api.createAudit({
        workspaceId: user.uid,
        title: title || file.name,
        file,
        targetColumn: targetColumn || undefined,
        positiveLabel: /^-?\d+(\.\d+)?$/.test(positiveLabel) ? Number(positiveLabel) : positiveLabel,
      });
    },
    onSuccess: (a) => nav(`/audits/${a.workspaceId}/${a.id}`),
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-3xl px-6 py-12"
    >
      <h1 className="font-display text-5xl italic">New audit</h1>
      <p className="mt-2 text-fg-muted">Upload a CSV. We'll sniff the schema, propose protected attributes, and pause for your confirmation.</p>

      <div className="mt-10 space-y-6">
        <UploadDropzone onFile={setFile} />

        <Card>
          <CardHeader>
            <CardTitle>Audit details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Title">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Adult Income — quarterly audit"
                className="input"
              />
            </Field>
            <Field label="Target column">
              <input
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                placeholder="income"
                className="input font-mono"
              />
            </Field>
            <Field label="Positive label">
              <input
                value={positiveLabel}
                onChange={(e) => setPositiveLabel(e.target.value)}
                placeholder=">50K or 1"
                className="input font-mono"
              />
            </Field>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={() => nav("/dashboard")}>Cancel</Button>
          <ShimmerButton disabled={!file || mut.isPending} onClick={() => mut.mutate()}>
            {mut.isPending ? "Uploading…" : "Start audit"}
          </ShimmerButton>
        </div>
        {mut.error && <p className="text-sm text-danger">{(mut.error as Error).message}</p>}
      </div>

      <style>{`.input {
        width: 100%;
        background: hsl(var(--bg-overlay));
        border: 1px solid hsl(var(--border-strong));
        border-radius: 0.5rem;
        padding: 0.55rem 0.75rem;
        color: hsl(var(--fg));
        font-size: 0.875rem;
        outline: none;
        transition: border-color 0.15s;
      }
      .input:focus { border-color: hsl(var(--primary)); }`}</style>
    </motion.div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs uppercase tracking-wider text-fg-subtle">{label}</span>
      {children}
    </label>
  );
}
