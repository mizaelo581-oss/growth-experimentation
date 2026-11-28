import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BookOpen, FlaskConical, LayoutDashboard, Lightbulb, Library } from "lucide-react";

const NAV = [
  { to: "/", label: "Painel", icon: LayoutDashboard },
  { to: "/hipoteses", label: "Biblioteca de hipóteses", icon: Library },
  { to: "/experimentos", label: "Experimentos", icon: FlaskConical },
  { to: "/aprendizados", label: "Aprendizados", icon: Lightbulb },
  { to: "/metodo", label: "Método", icon: BookOpen },
] as const;

function Mark() {
  return (
    <svg viewBox="0 0 34 21" className="h-5 w-8 shrink-0 fill-highlight" aria-hidden="true">
      <path d="M18.1758 14.4375L27.1611 5.48242L29.5811 7.89453L20.1387 17.3057H33.0029V20.7168H18.4561C18.4568 20.6936 18.46 20.6699 18.46 20.6465C18.4597 19.4751 17.5025 18.5254 16.3311 18.5254C15.1597 18.5254 14.2033 19.4752 14.2031 20.6465C14.2031 20.6699 14.2063 20.6936 14.207 20.7168H0V17.3057H13.0625L3.54297 7.81836L5.96289 5.40723L14.7705 14.1855V0H18.1758V14.4375Z" />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="bg-graphite text-graphite-foreground lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center gap-3 px-6 py-6">
          <Mark />
          <div className="min-w-0">
            <p className="font-serif text-lg leading-tight">Turivius</p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-graphite-muted">Growth Lab</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-col lg:overflow-visible">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm text-graphite-muted transition-colors hover:bg-graphite-soft hover:text-graphite-foreground"
              activeProps={{ className: "bg-graphite-soft !text-graphite-foreground" }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mx-6 mt-6 hidden border-t border-graphite-soft pt-5 text-xs leading-relaxed text-graphite-muted lg:block">
          Hipótese → priorização ICE → execução → análise → documentação.
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-10 lg:py-12">{children}</main>
    </div>
  );
}
