import { statusLabels } from "@/lib/missions/format";
import type { MissionStatus } from "@/lib/missions/types";

const styles: Record<MissionStatus, string> = {
  draft: "border-slate-200 bg-slate-100 text-slate-500",
  open: "border-amber-200 bg-amber-100 text-amber-800",
  claimed: "border-sky-200 bg-sky-100 text-sky-800",
  submitted: "border-violet-200 bg-violet-100 text-violet-800",
  approved: "border-emerald-200 bg-emerald-100 text-emerald-800",
  archived: "border-slate-200 bg-slate-200 text-slate-600"
};

export function StatusBadge({ status }: { status: MissionStatus }) {
  return (
    <span className={`inline-flex min-w-16 items-center justify-center rounded-md border px-2 py-1 text-xs font-medium ${styles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}
