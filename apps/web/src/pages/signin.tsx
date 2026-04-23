import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Scale, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { signInEmail, signUpEmail, signInWithGoogle } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Particles } from "@/components/magic/particles";

export default function SignIn() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      nav("/dashboard", { replace: true });
    } catch (e) {
      setError(prettyError(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signin") await signInEmail(email, password);
      else await signUpEmail(email, password);
      nav("/dashboard", { replace: true });
    } catch (err) {
      setError(prettyError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
      <Particles className="absolute inset-0 h-full w-full" density={40} />
      <div className="relative mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md items-center px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full"
        >
          <Card className="border-border-strong bg-bg-elevated/70 backdrop-blur-xl">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-saffron-dawn text-primary-fg shadow-[0_8px_32px_-8px_hsl(var(--primary)/0.6)]">
                <Scale className="h-6 w-6" />
              </div>
              <h1 className="font-display text-3xl italic tracking-tight">
                {mode === "signin" ? "Welcome back" : "Create account"}
              </h1>
              <p className="mt-2 text-sm text-fg-muted">
                {mode === "signin"
                  ? "Sign in to run fairness audits"
                  : "Start auditing in 60 seconds — no credit card"}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={handleGoogle}
              disabled={loading}
            >
              <GoogleGlyph />
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs uppercase tracking-widest text-fg-subtle">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={handleEmail} className="space-y-3">
              <Field
                icon={<Mail className="h-4 w-4" />}
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={setEmail}
                autoComplete="email"
                required
              />
              <Field
                icon={<Lock className="h-4 w-4" />}
                type="password"
                placeholder="Password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                minLength={8}
                required
              />
              {error && (
                <div className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
                  {error}
                </div>
              )}
              <Button type="submit" variant="gradient" size="lg" className="w-full" disabled={loading}>
                {loading ? "…" : mode === "signin" ? "Sign in" : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <button
              type="button"
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="mt-6 w-full text-center text-sm text-fg-muted hover:text-fg"
            >
              {mode === "signin" ? (
                <>New here? <span className="text-primary underline-offset-4 hover:underline">Create an account</span></>
              ) : (
                <>Already have an account? <span className="text-primary underline-offset-4 hover:underline">Sign in</span></>
              )}
            </button>
          </Card>

          <p className="mt-6 text-center text-xs text-fg-subtle">
            <Sparkles className="mr-1 inline h-3 w-3 text-primary" />
            Protected by Firebase Auth ·
            <Link to="/" className="ml-1 hover:text-primary">Back to home</Link>
          </p>
        </motion.div>
      </div>
    </main>
  );
}

function Field(props: {
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <label className="group relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle group-focus-within:text-primary">
        {props.icon}
      </span>
      <input
        type={props.type}
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        autoComplete={props.autoComplete}
        required={props.required}
        minLength={props.minLength}
        className="h-11 w-full rounded-lg border border-border bg-bg/60 pl-10 pr-3 text-sm text-fg placeholder:text-fg-subtle transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
    </label>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3.6 14.7 2.6 12 2.6 6.8 2.6 2.6 6.8 2.6 12s4.2 9.4 9.4 9.4c5.4 0 9-3.8 9-9.1 0-.6-.1-1.1-.2-1.6H12z"/>
      <path fill="#34A853" d="M3.9 7.3l3.2 2.3C8 7.7 9.9 6.4 12 6.4c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3.6 14.7 2.6 12 2.6 8.1 2.6 4.8 4.5 3.9 7.3z" opacity=".0"/>
    </svg>
  );
}

function prettyError(e: unknown): string {
  const msg = (e as { code?: string; message?: string })?.code ?? (e as Error)?.message ?? "Something went wrong";
  const map: Record<string, string> = {
    "auth/invalid-credential": "Invalid email or password.",
    "auth/user-not-found": "No account found. Try creating one.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "An account already exists for this email.",
    "auth/weak-password": "Password must be at least 8 characters.",
    "auth/popup-closed-by-user": "Sign-in cancelled.",
  };
  return map[msg] ?? String(msg);
}
