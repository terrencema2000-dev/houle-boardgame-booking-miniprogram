import { createSupabaseServiceRoleClient } from "@/lib/supabase/service-role";
import type { MissionCategory, ParticipantRole } from "@/lib/missions/types";

export type ReviewParticipant = {
  id: string;
  user_id: string;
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

export type ReviewSubmission = {
  id: string;
  submitted_by: string;
  checklist_done: boolean[];
  photo_urls: string[];
  signed_photo_urls: string[];
  note: string | null;
  created_at: string;
  users:
    | {
        name: string;
      }
    | Array<{
        name: string;
      }>
    | null;
};

export type ReviewMission = {
  id: string;
  title: string;
  category: MissionCategory;
  event_time: string | null;
  location: string | null;
  points: number;
  checklist: string[];
  mission_participants: ReviewParticipant[];
  submissions: ReviewSubmission[];
};

type ReviewMissionRow = Omit<ReviewMission, "checklist" | "mission_participants" | "submissions"> & {
  checklist: unknown;
  mission_participants: ReviewParticipant[] | null;
  submissions: Array<Omit<ReviewSubmission, "checklist_done" | "photo_urls" | "signed_photo_urls"> & { checklist_done: unknown; photo_urls: unknown }> | null;
};

function normalizeChecklist(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function normalizeBooleans(value: unknown): boolean[] {
  return Array.isArray(value) ? value.map((item) => item === true) : [];
}

function normalizeStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.length > 0) : [];
}

export async function listSubmittedMissionsForReview(): Promise<ReviewMission[]> {
  const supabase = createSupabaseServiceRoleClient();
  const { data, error } = await supabase
    .from("missions")
    .select(
      `
      id,
      title,
      category,
      event_time,
      location,
      points,
      checklist,
      mission_participants (
        id,
        user_id,
        role,
        users (
          name,
          avatar_url
        )
      ),
      submissions (
        id,
        submitted_by,
        checklist_done,
        photo_urls,
        note,
        created_at,
        users (
          name
        )
      )
    `
    )
    .eq("status", "submitted")
    .order("event_time", { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as unknown as ReviewMissionRow[];
  return Promise.all(
    rows.map(async (row) => {
      const submissions = await Promise.all(
        (row.submissions ?? [])
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .map(async (submission) => {
            const photoPaths = normalizeStrings(submission.photo_urls);
            const signed_photo_urls = await Promise.all(
              photoPaths.map(async (path) => {
                const { data: signedData } = await supabase.storage.from("mission-proofs").createSignedUrl(path, 60 * 10);
                return signedData?.signedUrl ?? "";
              })
            );

            return {
              ...submission,
              checklist_done: normalizeBooleans(submission.checklist_done),
              photo_urls: photoPaths,
              signed_photo_urls: signed_photo_urls.filter(Boolean)
            };
          })
      );

      return {
        ...row,
        checklist: normalizeChecklist(row.checklist),
        mission_participants: row.mission_participants ?? [],
        submissions
      };
    })
  );
}
