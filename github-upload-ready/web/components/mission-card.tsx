import Link from "next/link";
import { categoryLabels, categoryMarks, formatMissionTime, getParticipantCount } from "@/lib/missions/format";
import type { MissionSummary } from "@/lib/missions/types";
import { StatusBadge } from "@/components/status-badge";

const cardStyles: Record<MissionSummary["status"], string> = {
  draft: "border-slate-200 bg-white",
  open: "border-amber-200 bg-amber-50",
  claimed: "border-sky-200 bg-sky-50",
  submitted: "border-violet-200 bg-violet-50",
  approved: "border-emerald-200 bg-emerald-50",
  archived: "border-slate-200 bg-slate-100"
};

export function MissionCard({ mission }: { mission: MissionSummary }) {
  return (
    <Link
      href={`/missions/${mission.id}`}
      className={`block h-full rounded-lg border p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md ${cardStyles[mission.status]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/80 bg-white text-sm font-semibold text-amber-800 shadow-sm">
            {categoryMarks[mission.category]}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{categoryLabels[mission.category]}</p>
            <h2 className="mt-1 line-clamp-2 text-base font-semibold leading-6 text-slate-900">{mission.title}</h2>
          </div>
        </div>
        <StatusBadge status={mission.status} />
      </div>

      <div className="mt-4 grid gap-2 text-sm text-slate-600">
        <p>{formatMissionTime(mission.event_time)}</p>
        <p>{mission.location ?? "地点待定"}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
        <span className="rounded-md bg-slate-100 px-2.5 py-1">{mission.points} 分</span>
        <span className="rounded-md bg-slate-100 px-2.5 py-1">{getParticipantCount(mission.mission_participants.length)}</span>
        {mission.cancelled ? <span className="rounded-md bg-red-50 px-2.5 py-1 text-red-700">已取消</span> : null}
      </div>
    </Link>
  );
}
