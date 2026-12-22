import { Info } from "lucide-react";
import { useSyncExternalStore } from "react";

import { currentRole, setDemoRole, type DemoRole } from "@/demo/client";
import { cn } from "@/lib/utils";

const ROLES: { value: DemoRole; label: string; hint: string }[] = [
  { value: "admin", label: "Owner", hint: "Sees reports, prices, inventory and settings." },
  { value: "staff", label: "Attendant", hint: "Sees only the floor board and today's tickets." },
];

// Re-renders when the demo role changes (the client announces it through auth state; a tick of
// the store keeps this banner in step without wiring it into React Query).
function subscribe(cb: () => void) {
  window.addEventListener("demo-role", cb);
  return () => window.removeEventListener("demo-role", cb);
}

export function DemoBanner() {
  const role = useSyncExternalStore(subscribe, currentRole, currentRole);
  return (
    <div className="border-b bg-primary/10 text-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <p className="flex items-center gap-2 text-foreground">
          <Info className="size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <strong className="font-semibold">Demo.</strong> A read-only snapshot of one shop.
            <span className="hidden sm:inline"> Frozen at 8:50 pm on 19 Nov 2026.</span> Nothing you
            do is saved.
          </span>
        </p>
        <div
          role="group"
          aria-label="View the demo as"
          className="ml-auto inline-flex rounded-lg border bg-background p-0.5"
        >
          {ROLES.map((r) => (
            <button
              key={r.value}
              type="button"
              title={r.hint}
              aria-pressed={role === r.value}
              onClick={() => setDemoRole(r.value)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                role === r.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
