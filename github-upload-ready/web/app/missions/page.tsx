import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { MissionCard } from "@/components/mission-card";
import { getSessionContext } from "@/lib/auth";
import { listMissions } from "@/lib/missions/queries";

export const dynamic = "force-dynamic";

export default async function MissionsPage() {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  const missions = await listMissions();

  return (
    <AppShell session={session} eyebrow="Mission Board" title="任务板">
      <section>
        {missions.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {missions.map((mission) => (
              <MissionCard key={mission.id} mission={mission} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
            当前还没有可展示的任务。
          </div>
        )}
      </section>
    </AppShell>
  );
}
