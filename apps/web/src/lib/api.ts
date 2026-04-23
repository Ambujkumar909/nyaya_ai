import { auth } from "./firebase";
import type { Audit } from "@nyaya/shared-types";

const BASE = "/api";

async function authed(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await auth.currentUser?.getIdToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("content-type") && init.body && !(init.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: { message: res.statusText } }));
    throw new Error(err?.error?.message ?? `HTTP ${res.status}`);
  }
  return res;
}

export const api = {
  async listAudits(workspaceId: string): Promise<Audit[]> {
    const res = await authed(`/v1/audits/${workspaceId}`);
    return res.json();
  },
  async getAudit(workspaceId: string, auditId: string): Promise<Audit> {
    const res = await authed(`/v1/audits/${workspaceId}/${auditId}`);
    return res.json();
  },
  async createAudit(params: { workspaceId: string; title: string; file: File; targetColumn?: string; positiveLabel?: string | number }): Promise<Audit> {
    const form = new FormData();
    form.append("file", params.file);
    form.append(
      "payload",
      JSON.stringify({
        workspaceId: params.workspaceId,
        title: params.title,
        module: "dataset",
        targetColumn: params.targetColumn,
        positiveLabel: params.positiveLabel,
      }),
    );
    const res = await authed("/v1/audits", { method: "POST", body: form });
    return res.json();
  },
  async confirmAttributes(workspaceId: string, auditId: string, confirmedAttributes: unknown[]): Promise<void> {
    await authed(`/v1/audits/${workspaceId}/${auditId}/confirm-attributes`, {
      method: "POST",
      body: JSON.stringify({ confirmedAttributes }),
    });
  },
};
