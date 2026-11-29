import Link from "next/link";
import {
  BookOpen,
  Building2,
  ChevronRight,
  Cog,
  FlaskConical,
  Radio,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { requireUser } from "@/lib/auth/dal";
import { countPdfsByBranch } from "@/lib/data/pdfs";
import { DEPARTMENT_GROUPS } from "@/lib/constants";
import { displayName } from "@/lib/display-name";

export const metadata = { title: "Notes — Cram Cloud" };

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  CSE: BookOpen,
  AI: Sparkles,
  ECE: Radio,
  Civil: Building2,
  Mechanical: Cog,
  Biotech: FlaskConical,
};

function noteCount(n: number) {
  return n === 0 ? "No notes yet" : `${n} ${n === 1 ? "note" : "notes"}`;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const counts = await countPdfsByBranch();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-semibold text-balance">Welcome back, {displayName(user.email)}</h1>
        <p className="text-muted-foreground mt-1">Choose your branch to find your semester&rsquo;s notes.</p>
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEPARTMENT_GROUPS.map((dept) => {
          const Icon = DEPARTMENT_ICONS[dept.name] ?? BookOpen;
          const total = dept.branches.reduce((sum, b) => sum + (counts[b.value] ?? 0), 0);
          const single = dept.branches.length === 1;

          const heading = (
            <span className="flex items-center gap-3">
              <span className="bg-accent flex size-9 shrink-0 items-center justify-center rounded-full">
                <Icon className="text-accent-foreground size-4.5" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{dept.name}</span>
                <span className="text-muted-foreground block text-sm">{noteCount(total)}</span>
              </span>
              {single && <ChevronRight className="text-muted-foreground size-4" aria-hidden />}
            </span>
          );

          return (
            <section key={dept.name} aria-label={dept.name} className="bg-card ring-foreground/10 rounded-xl ring-1">
              {single ? (
                <Link
                  href={`/dashboard/${dept.branches[0].value}`}
                  className="hover:bg-accent/60 block rounded-xl p-4 transition-colors"
                >
                  {heading}
                </Link>
              ) : (
                <>
                  <div className="p-4 pb-2">{heading}</div>
                  <ul className="px-2 pb-2">
                    {dept.branches.map((branch) => (
                      <li key={branch.value}>
                        <Link
                          href={`/dashboard/${branch.value}`}
                          className="hover:bg-accent/60 flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm transition-colors"
                        >
                          <span className="flex-1 font-medium">{branch.label.replace(`${dept.name} - `, "")}</span>
                          <span className="text-muted-foreground tabular-nums">{counts[branch.value] ?? 0}</span>
                          <ChevronRight className="text-muted-foreground size-4" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
