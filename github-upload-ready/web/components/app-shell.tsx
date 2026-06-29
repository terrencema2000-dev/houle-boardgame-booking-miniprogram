import { AppNav } from "@/components/app-nav";
import type { SessionContext } from "@/lib/auth";

export function AppShell({
  session,
  title,
  eyebrow,
  children
}: {
  session: SessionContext;
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  const displayName = session.profile?.name ?? session.user.email ?? "未命名用户";
  const role = session.profile?.role ?? "volunteer";

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-5">
      <header className="mb-5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="min-w-0">
          <p className="text-xs font-medium text-amber-700">{eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">
            {displayName} · {role === "admin" ? "部长" : "志愿者"}
          </p>
        </div>
        <AppNav role={role} />
      </header>
      {children}
    </main>
  );
}
