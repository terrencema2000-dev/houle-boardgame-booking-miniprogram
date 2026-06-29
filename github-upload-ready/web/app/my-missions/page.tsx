import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { MissionCard } from "@/components/mission-card";
import { getSessionContext } from "@/lib/auth";
import { roleLabels, statusLabels } from "@/lib/missions/format";
import { listMyMissions } from "@/lib/missions/queries";
import type { MissionStatus } from "@/lib/missions/types";

export const dynamic = "force-dynamic";

const statusOrder: MissionStatus[] = ["open", "claimed", "submitted", "approved", "archived", "draft"];

export default async function MyMissionsPage() {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  const missions = await listMyMissions(session.user.id);
  const grouped = statusOrder
    .map((status) => ({
      status,
      missions: missions.filter((mission) => mission.status === status)
    }))
    .filter((group) => group.missions.length > 0);

  return (
    <AppShell session={session} eyebrow="My Missions" title="我的任务">
      <section className="space-y-5">
        {grouped.length > 0 ? (
          grouped.map((group) => (
            <div key={group.status}>
              <h2 className="mb-3 text-sm font-semibold text-slate-700">{statusLabels[group.status]}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.missions.map((mission) => (
                  <div key={mission.id} className="space-y-2">
                    <MissionCard mission={mission} />
                    <p className="px-1 text-xs font-medium text-slate-500">我的角色：{roleLabels[mission.my_role]}</p>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">你还没有参与任务。</div>
        )}
      </section>
    </AppShell>
  );
}
