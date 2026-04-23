import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {}

export const ShimmerButton = React.forwardRef<HTMLButtonElement, Props>(
  ({ className, children, ...props }, ref) => (
    <motion.button
      ref={ref}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className={cn(
        "relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl px-6 h-12 text-base font-semibold text-primary-fg",
        "bg-saffron-dawn shadow-[0_12px_40px_-8px_hsl(var(--primary)/0.45)]",
        className,
      )}
      {...(props as unknown as Record<string, unknown>)}
    >
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-0 animate-shimmer bg-[linear-gradient(110deg,transparent_40%,rgba(255,255,255,0.35)_50%,transparent_60%)] bg-[length:200%_100%]"
      />
    </motion.button>
  ),
);
ShimmerButton.displayName = "ShimmerButton";
