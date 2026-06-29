import type { MissionCategory, MissionStatus, ParticipantRole } from "@/lib/missions/types";

export const categoryLabels: Record<MissionCategory, string> = {
  ktv: "KTV",
  boardgame: "桌游",
  chore: "临时事务"
};

export const categoryMarks: Record<MissionCategory, string> = {
  ktv: "K",
  boardgame: "桌",
  chore: "事"
};

export const statusLabels: Record<MissionStatus, string> = {
  draft: "草稿",
  open: "待认领",
  claimed: "已认领",
  submitted: "待审核",
  approved: "完成",
  archived: "归档"
};

export const roleLabels: Record<ParticipantRole, string> = {
  owner: "负责人",
  deputy: "副负责人",
  participant: "参与者"
};

export function formatMissionTime(value: string | null) {
  if (!value) {
    return "时间待定";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function getParticipantCount(count: number) {
  return `${count} 人参与`;
}
