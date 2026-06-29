import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ReviewActions } from "@/components/review-actions";
import { getSessionContext } from "@/lib/auth";
import { categoryLabels, formatMissionTime, roleLabels } from "@/lib/missions/format";
import { listSubmittedMissionsForReview } from "@/lib/missions/review";

export const dynamic = "force-dynamic";

function getProfileName(value: { name: string } | Array<{ name: string }> | null) {
  return Array.isArray(value) ? value[0]?.name ?? "未命名用户" : value?.name ?? "未命名用户";
}

export default async function ReviewPage() {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  if (session.profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const missions = await listSubmittedMissionsForReview();

  return (
    <AppShell session={session} eyebrow="Review Center" title="审核中心">
      <section className="space-y-4">
        {missions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">当前没有待审核任务。</div>
        ) : (
          missions.map((mission) => {
            const latestSubmission = mission.submissions[0];

            return (
              <article key={mission.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <p className="text-sm font-medium text-amber-700">{categoryLabels[mission.category]}</p>
                  <h2 className="mt-2 text-xl font-semibold leading-7 text-slate-900">{mission.title}</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {formatMissionTime(mission.event_time)} · {mission.location ?? "地点待定"} · {mission.points} 分
                  </p>
                </div>

                <div className="mt-5">
                  <h3 className="text-sm font-semibold text-slate-900">参与者</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {mission.mission_participants.map((participant) => (
                      <span key={participant.id} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {getProfileName(participant.users)} · {roleLabels[participant.role]}
                      </span>
                    ))}
                  </div>
                </div>

                {latestSubmission ? (
                  <div className="mt-5 rounded-lg bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-900">提交内容</p>
                    <p className="mt-1 text-sm text-slate-600">
                      提交人：{getProfileName(latestSubmission.users)} · {new Date(latestSubmission.created_at).toLocaleString("zh-CN")}
                    </p>

                    <div className="mt-4 space-y-2">
                      {mission.checklist.map((item, index) => (
                        <div key={item} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                          <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${latestSubmission.checklist_done[index] ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                            {latestSubmission.checklist_done[index] ? "✓" : "-"}
                          </span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                    {latestSubmission.signed_photo_urls.length > 0 ? (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        {latestSubmission.signed_photo_urls.map((url) => (
                          <a key={url} href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200 bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="任务证明" className="aspect-square w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-4 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600">未上传照片。</p>
                    )}

                    {latestSubmission.note ? <p className="mt-4 rounded-lg bg-white p-3 text-sm text-slate-700">{latestSubmission.note}</p> : null}
                  </div>
                ) : null}

                <ReviewActions missionId={mission.id} />
              </article>
            );
          })
        )}
      </section>
    </AppShell>
  );
}
