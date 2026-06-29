"use client";

import { useFormState, useFormStatus } from "react-dom";
import { approveMission, rejectMission } from "@/lib/missions/actions";

const initialState = {
  ok: true,
  message: " "
};

function ActionButton({ children, variant }: { children: string; variant: "approve" | "reject" }) {
  const status = useFormStatus();
  const className =
    variant === "approve"
      ? "inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
      : "inline-flex w-full items-center justify-center rounded-lg border border-red-200 px-4 py-3 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-70";

  return (
    <button type="submit" disabled={status.pending} className={className}>
      {status.pending ? "处理中..." : children}
    </button>
  );
}

export function ReviewActions({ missionId }: { missionId: string }) {
  const [approveState, approveAction] = useFormState(approveMission, initialState);
  const [rejectState, rejectAction] = useFormState(rejectMission, initialState);
  const visibleState = approveState.message.trim() ? approveState : rejectState;

  return (
    <div className="mt-5 grid gap-3">
      <form action={approveAction}>
        <input type="hidden" name="missionId" value={missionId} />
        <ActionButton variant="approve">审核通过</ActionButton>
      </form>

      <form action={rejectAction} className="space-y-3">
        <input type="hidden" name="missionId" value={missionId} />
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">驳回理由</span>
          <textarea
            name="reviewNote"
            rows={3}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-amber-200"
            placeholder="说明需要修改的地方"
          />
        </label>
        <ActionButton variant="reject">驳回</ActionButton>
      </form>

      <p className={`min-h-5 text-sm ${visibleState.ok ? "text-slate-600" : "text-red-600"}`}>{visibleState.message}</p>
    </div>
  );
}
