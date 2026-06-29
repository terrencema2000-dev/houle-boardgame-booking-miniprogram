import { redirect } from "next/navigation";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { getSessionContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  const profile = session.profile;
  const displayName = profile?.name ?? session.user.email ?? "未命名用户";
  const role = profile?.role ?? "volunteer";

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-4 py-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-amber-700">Dashboard</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">你好，{displayName}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">{role === "admin" ? "部长" : "志愿者"}</span>
          <span className="text-slate-500">{session.user.email}</span>
        </div>
        <div className="mt-6 grid gap-3">
          <Link className="rounded-lg bg-slate-900 px-4 py-3 text-center text-sm font-medium text-white" href="/missions">
            查看任务板
          </Link>
          <Link className="rounded-lg border border-slate-300 px-4 py-3 text-center text-sm font-medium text-slate-700" href="/my-missions">
            我的任务
          </Link>
          <Link className="rounded-lg border border-slate-300 px-4 py-3 text-center text-sm font-medium text-slate-700" href="/leaderboard">
            贡献榜
          </Link>
          {role === "admin" ? (
            <Link className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-800" href="/review">
              审核中心
            </Link>
          ) : null}
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
