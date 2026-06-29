export type MissionCategory = "ktv" | "boardgame" | "chore";
export type MissionStatus = "draft" | "open" | "claimed" | "submitted" | "approved" | "archived";
export type ParticipantRole = "owner" | "deputy" | "participant";

export type MissionTemplate = {
  id: string;
  title: string;
  category: MissionCategory;
  default_location: string | null;
  default_points: number;
  checklist: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type MissionParticipant = {
  id: string;
  user_id: string;
  role: ParticipantRole;
  joined_at: string;
  users: {
    name: string;
    avatar_url: string | null;
  } | null;
};

export type MissionSummary = {
  id: string;
  title: string;
  category: MissionCategory;
  event_time: string | null;
  location: string | null;
  points: number;
  checklist: string[];
  status: MissionStatus;
  cancelled: boolean;
  mission_participants: MissionParticipant[];
};

export type MissionDetail = MissionSummary & {
  review_note: string | null;
  reviewed_at: string | null;
};
