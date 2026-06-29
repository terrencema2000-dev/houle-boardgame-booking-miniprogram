import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { TemplateCard, TemplateCreateForm } from "@/components/template-forms";
import { getSessionContext } from "@/lib/auth";
import { listMissionTemplates } from "@/lib/missions/queries";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const session = await getSessionContext();

  if (!session) {
    redirect("/login");
  }

  if (session.profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const templates = await listMissionTemplates();

  return (
    <AppShell session={session} eyebrow="Templates" title="任务模板">
      <section className="space-y-4">
        {templates.length > 0 ? (
          templates.map((template) => <TemplateCard key={template.id} template={template} />)
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">当前还没有模板。</div>
        )}
        <TemplateCreateForm />
      </section>
    </AppShell>
  );
}
