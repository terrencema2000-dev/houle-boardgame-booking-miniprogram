import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MissionDetail, MissionParticipant, MissionSummary, MissionTemplate, ParticipantRole } from "@/lib/missions/types";

type ParticipantRow = Omit<MissionParticipant, "users" | "role"> & {
  role: ParticipantRole;
  users:
    | {
        name: string;
        avatar_url: string | null;
      }
    | Array<{
        name: string;
        avatar_url: string | null;
      }>
    | null;
};

type MissionRow = Omit<MissionSummary, "checklist" | "mission_participants"> & {
  checklist: unknown;
  mission_participants: ParticipantRow[] | null;
};

type MissionDetailRow = Omit<MissionDetail, "checklist" | "mission_participants"> & {
  checklist: unknown;
  mission_participants: MissionParticipant[] | null;
};

type MissionTemplateRow = Omit<MissionTemplate, "checklist"> & {
  checklist: unknown;
};

const missionSelect = `
  id,
  title,
  category,
  event_time,
  location,
  points,
  checklist,
  status,
  cancelled,
  mission_participants (
    id,
    user_id,
    role,
    joined_at,
    users (
      name,
      avatar_url
    )
  )
`;

function normalizeChecklist(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

function normalizeParticipant(participant: ParticipantRow): MissionParticipant {
  const profile = Array.isArray(participant.users) ? participant.users[0] ?? null : participant.users;

  return {
    ...participant,
    users: profile
  };
}

function normalizeMission(row: MissionRow): MissionSummary {
  return {
    ...row,
    checklist: normalizeChecklist(row.checklist),
    mission_participants: (row.mission_participants ?? []).map(normalizeParticipant)
  };
}

export async function listMissions(): Promise<MissionSummary[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("missions")
    .select(missionSelect)
    .order("event_time", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as unknown as MissionRow[]).map(normalizeMission);
}

export async function getMission(id: string): Promise<MissionDetail> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("missions")
    .select(
      `
      ${missionSelect},
      review_note,
      reviewed_at
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    notFound();
  }

  const row = data as unknown as MissionDetailRow;
  return {
    ...normalizeMission(row),
    review_note: row.review_note,
    reviewed_at: row.reviewed_at
  };
}

type MyMissionParticipantRow = Pick<MissionParticipant, "id" | "user_id" | "role" | "joined_at"> & {
  missions: MissionRow | MissionRow[] | null;
};

export type MyMission = MissionSummary & {
  my_role: ParticipantRole;
};

export async function listMyMissions(userId: string): Promise<MyMission[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("mission_participants")
    .select(
      `
      id,
      user_id,
      role,
      joined_at,
      missions (
        ${missionSelect}
      )
    `
    )
    .eq("user_id", userId)
    .order("joined_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as unknown as MyMissionParticipantRow[])
    .map((row) => {
      const missionRow = Array.isArray(row.missions) ? row.missions[0] ?? null : row.missions;
      if (!missionRow) {
        return null;
      }

      return {
        ...normalizeMission(missionRow),
        my_role: row.role
      };
    })
    .filter((mission): mission is MyMission => mission !== null);
}

export type LeaderboardEntry = {
  user_id: string;
  name: string;
  avatar_url: string | null;
  total_points: number;
  completed_missions: number;
  owner_count: number;
  participation_count: number;
};

export async function listLeaderboard(): Promise<LeaderboardEntry[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("leaderboard_view")
    .select("user_id, name, avatar_url, total_points, completed_missions, owner_count, participation_count")
    .order("total_points", { ascending: false })
    .order("completed_missions", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as LeaderboardEntry[];
}

export async function listMissionTemplates(): Promise<MissionTemplate[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("mission_templates")
    .select("id, title, category, default_location, default_points, checklist, created_by, created_at, updated_at")
    .order("category", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as MissionTemplateRow[]).map((template) => ({
    ...template,
    checklist: normalizeChecklist(template.checklist)
  }));
}
