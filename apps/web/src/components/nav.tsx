import { Link, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { Scale, LogOut } from "lucide-react";
import { Button } from "./ui/button";
import { signInWithGoogle, signOut } from "@/lib/firebase";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export function Nav() {
  const { user, loading } = useAuth();
  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 glass border-b border-border"
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-saffron-dawn text-primary-fg">
            <Scale className="h-4 w-4" />
          </div>
          <span className="font-display text-xl italic tracking-tight">Nyaya<span className="text-primary">AI</span></span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavItem to="/dashboard">Dashboard</NavItem>
          <NavItem to="/audits/new">New audit</NavItem>
          <NavItem to="/docs">Docs</NavItem>
        </nav>

        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <>
              <span className="hidden text-sm text-fg-muted sm:inline">{user.email}</span>
              <Button variant="ghost" size="icon" onClick={() => signOut()} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button variant="default" size="sm" onClick={() => signInWithGoogle()}>
              Sign in with Google
            </Button>
          )}
        </div>
      </div>
    </motion.header>
  );
}

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
          isActive ? "bg-bg-elevated text-fg" : "text-fg-muted hover:text-fg hover:bg-bg-elevated/60",
        )
      }
    >
      {children}
    </NavLink>
  );
}
