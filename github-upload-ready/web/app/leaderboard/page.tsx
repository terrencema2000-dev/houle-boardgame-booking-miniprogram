import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { LeaderboardChart } from "@/components/leaderboard-chart";
import { getSessionContext } from "@/lib/auth";
import { listLeaderboard } from "@/lib/missions/queries";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  const entries = await listLeaderboard();

  return (
    <AppShell session={session} eyebrow="Leaderboard" title="贡献榜">
      <section className="space-y-3">
        {entries.length > 0 ? (
          <>
            <LeaderboardChart entries={entries} />
            {entries.map((entry) => (
              <article key={entry.user_id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-slate-900">{entry.name}</h2>
                    <p className="mt-1 text-sm text-slate-600">总积分 {entry.total_points}</p>
                  </div>
                  <span className="rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-800">{entry.total_points} 分</span>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <dt className="font-medium text-slate-500">完成任务</dt>
                    <dd className="mt-1 text-base font-semibold text-slate-900">{entry.completed_missions}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <dt className="font-medium text-slate-500">负责人</dt>
                    <dd className="mt-1 text-base font-semibold text-slate-900">{entry.owner_count}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <dt className="font-medium text-slate-500">参与次数</dt>
                    <dd className="mt-1 text-base font-semibold text-slate-900">{entry.participation_count}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">还没有积分记录。</div>
        )}
      </section>
    </AppShell>
  );
}
