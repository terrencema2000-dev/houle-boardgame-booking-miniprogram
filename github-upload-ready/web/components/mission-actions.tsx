"use client";

import { useFormState, useFormStatus } from "react-dom";
import { cancelMissionClaim, claimMission } from "@/lib/missions/actions";

const initialState = {
  ok: true,
  message: " "
};

function SubmitButton({ children, variant }: { children: string; variant: "primary" | "secondary" }) {
  const status = useFormStatus();
  const className =
    variant === "primary"
      ? "inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
      : "inline-flex w-full items-center justify-center rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70";

  return (
    <button type="submit" disabled={status.pending} className={className}>
      {status.pending ? "处理中..." : children}
    </button>
  );
}

export function MissionActions({
  missionId,
  canClaim,
  canCancel
}: {
  missionId: string;
  canClaim: boolean;
  canCancel: boolean;
}) {
  const [claimState, claimAction] = useFormState(claimMission, initialState);
  const [cancelState, cancelAction] = useFormState(cancelMissionClaim, initialState);
  const visibleMessage = claimState.message.trim() ? claimState : cancelState;

  if (!canClaim && !canCancel) {
    return null;
  }

  return (
    <div className="mt-6 space-y-3">
      {canClaim ? (
        <form action={claimAction}>
          <input type="hidden" name="missionId" value={missionId} />
          <SubmitButton variant="primary">认领任务</SubmitButton>
        </form>
      ) : null}

      {canCancel ? (
        <form action={cancelAction}>
          <input type="hidden" name="missionId" value={missionId} />
          <SubmitButton variant="secondary">取消认领</SubmitButton>
        </form>
      ) : null}

      <p className={`min-h-5 text-sm ${visibleMessage.ok ? "text-slate-600" : "text-red-600"}`}>{visibleMessage.message}</p>
    </div>
  );
}
