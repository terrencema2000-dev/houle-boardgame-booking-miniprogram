import type { LeaderboardEntry } from "@/lib/missions/queries";

export function LeaderboardChart({ entries }: { entries: LeaderboardEntry[] }) {
  const topEntries = entries.slice(0, 10);
  const maxPoints = Math.max(...topEntries.map((entry) => entry.total_points), 1);

  if (topEntries.length === 0) {
    return null;
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">积分概览</h2>
          <p className="mt-1 text-sm text-slate-600">看见大家的贡献，也看见每一次参与。</p>
        </div>
        <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">总积分</span>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div className="flex h-56 min-w-full items-end gap-3 border-b border-l border-slate-200 px-2">
          {topEntries.map((entry) => {
            const height = Math.max((entry.total_points / maxPoints) * 160, entry.total_points > 0 ? 18 : 4);

            return (
              <div key={entry.user_id} className="flex w-16 shrink-0 flex-col items-center justify-end gap-2">
                <span className="text-xs font-medium text-slate-600">{entry.total_points}</span>
                <div
                  className="w-9 rounded-t-lg bg-amber-300 transition"
                  style={{
                    height
                  }}
                />
                <span className="line-clamp-2 min-h-8 text-center text-xs leading-4 text-slate-600">{entry.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
