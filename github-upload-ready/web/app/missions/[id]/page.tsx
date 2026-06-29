import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { MissionActions } from "@/components/mission-actions";
import { StatusBadge } from "@/components/status-badge";
import { SubmissionForm } from "@/components/submission-form";
import { getSessionContext } from "@/lib/auth";
import { categoryLabels, formatMissionTime, roleLabels } from "@/lib/missions/format";
import { getMission } from "@/lib/missions/queries";

export const dynamic = "force-dynamic";

export default async function MissionDetailPage({
  params
}: {
  params: {
    id: string;
  };
}) {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  const mission = await getMission(params.id);
  const currentParticipant = mission.mission_participants.find((participant) => participant.user_id === session.user.id);
  const isClaimableStatus = mission.status === "open" || mission.status === "claimed";
  const canClaim = isClaimableStatus && !mission.cancelled && !currentParticipant;
  const canCancel = isClaimableStatus && !mission.cancelled && Boolean(currentParticipant);
  const canSubmit = mission.status === "claimed" && !mission.cancelled && Boolean(currentParticipant);

  return (
    <AppShell session={session} eyebrow="Mission Detail" title="任务详情">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-amber-700">{categoryLabels[mission.category]}</p>
            <h2 className="mt-2 text-2xl font-semibold leading-8 tracking-tight text-slate-900">{mission.title}</h2>
          </div>
          <StatusBadge status={mission.status} />
        </div>

        <dl className="mt-5 grid gap-3 text-sm">
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="font-medium text-slate-500">时间</dt>
            <dd className="mt-1 text-slate-900">{formatMissionTime(mission.event_time)}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="font-medium text-slate-500">地点</dt>
            <dd className="mt-1 text-slate-900">{mission.location ?? "地点待定"}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="font-medium text-slate-500">积分</dt>
            <dd className="mt-1 text-slate-900">{mission.points} 分</dd>
          </div>
        </dl>

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-slate-900">Checklist</h3>
          {mission.checklist.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {mission.checklist.map((item) => (
                <li key={item} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600">暂无 checklist。</p>
          )}
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-slate-900">参与者</h3>
          {mission.mission_participants.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {mission.mission_participants.map((participant) => (
                <li key={participant.id} className="flex items-center justify-between gap-3 px-3 py-3 text-sm">
                  <span className="min-w-0 truncate text-slate-900">{participant.users?.name ?? "未命名用户"}</span>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {roleLabels[participant.role]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600">还没有参与者。</p>
          )}
        </div>

        {mission.review_note ? (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            {mission.review_note}
          </div>
        ) : null}

        <MissionActions missionId={mission.id} canClaim={canClaim} canCancel={canCancel} />

        {canSubmit ? <SubmissionForm missionId={mission.id} userId={session.user.id} checklist={mission.checklist} /> : null}

        <Link className="mt-6 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700" href="/missions">
          返回任务板
        </Link>
      </section>
    </AppShell>
  );
}
