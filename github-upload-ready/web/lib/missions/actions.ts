"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/service-role";
import type { MissionCategory, MissionParticipant, MissionStatus, ParticipantRole } from "@/lib/missions/types";

type ActionState = {
  message: string;
  ok: boolean;
};

type MissionForAction = {
  id: string;
  status: MissionStatus;
  cancelled: boolean;
  checklist?: unknown;
  mission_participants: Array<Pick<MissionParticipant, "id" | "user_id" | "role" | "joined_at">> | null;
};

const mutableClaimStatuses: MissionStatus[] = ["open", "claimed"];
const missionCategories: MissionCategory[] = ["ktv", "boardgame", "chore"];

async function getCurrentUserId() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/login");
  }

  return data.user.id;
}

async function requireAdminUserId() {
  const userId = await getCurrentUserId();
  const serviceSupabase = createSupabaseServiceRoleClient();
  const { data, error } = await serviceSupabase.from("users").select("role").eq("id", userId).maybeSingle();

  if (error || data?.role !== "admin") {
    throw new Error("Only admins can review missions.");
  }

  return userId;
}

async function loadMissionForAction(missionId: string): Promise<MissionForAction | null> {
  const serviceSupabase = createSupabaseServiceRoleClient();
  const { data, error } = await serviceSupabase
    .from("missions")
    .select(
      `
      id,
      status,
      cancelled,
      checklist,
      mission_participants (
        id,
        user_id,
        role,
        joined_at
      )
    `
    )
    .eq("id", missionId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data as MissionForAction | null;
}

function sortParticipants(participants: MissionForAction["mission_participants"]) {
  return [...(participants ?? [])].sort((a, b) => new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime());
}

function getNextRole(participants: MissionForAction["mission_participants"]): ParticipantRole {
  const current = participants ?? [];
  const hasOwner = current.some((participant) => participant.role === "owner");
  const hasDeputy = current.some((participant) => participant.role === "deputy");

  if (!hasOwner) {
    return "owner";
  }

  if (!hasDeputy) {
    return "deputy";
  }

  return "participant";
}

function isUniqueClaimRace(message: string) {
  return message.includes("mission_participants_one_role_per_user") || message.includes("mission_participants_one_owner") || message.includes("mission_participants_one_deputy");
}

function normalizeBooleanList(value: FormDataEntryValue | null, expectedLength: number) {
  const raw = typeof value === "string" ? value : "[]";
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = [];
  }

  if (!Array.isArray(parsed)) {
    return Array.from({ length: expectedLength }, () => false);
  }

  return Array.from({ length: expectedLength }, (_, index) => parsed[index] === true);
}

function normalizeStringList(value: FormDataEntryValue | null) {
  const raw = typeof value === "string" ? value : "[]";
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function getChecklistLength(value: unknown) {
  return Array.isArray(value) ? value.length : 0;
}

function calculateAwardPoints(basePoints: number, role: ParticipantRole) {
  if (role === "owner") {
    return Math.ceil(basePoints * 1.5);
  }

  if (role === "deputy") {
    return Math.ceil(basePoints * 1.2);
  }

  return basePoints;
}

function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeNullableText(value: FormDataEntryValue | null) {
  const text = normalizeText(value);
  return text ? text : null;
}

function normalizeCategory(value: FormDataEntryValue | null): MissionCategory | null {
  const text = normalizeText(value);
  return missionCategories.includes(text as MissionCategory) ? (text as MissionCategory) : null;
}

function normalizePoints(value: FormDataEntryValue | null) {
  const numberValue = Number(normalizeText(value));
  return Number.isInteger(numberValue) && numberValue >= 0 ? numberValue : null;
}

function normalizeChecklistText(value: FormDataEntryValue | null) {
  return normalizeText(value)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeEventTime(value: FormDataEntryValue | null) {
  const text = normalizeText(value);

  if (!text) {
    return null;
  }

  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function claimMission(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const missionId = String(formData.get("missionId") ?? "");
  const userId = await getCurrentUserId();

  if (!missionId) {
    return { ok: false, message: "任务不存在。" };
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const mission = await loadMissionForAction(missionId);

    if (!mission) {
      return { ok: false, message: "任务不存在。" };
    }

    if (mission.cancelled || !mutableClaimStatuses.includes(mission.status)) {
      return { ok: false, message: "当前任务不可认领。" };
    }

    const participants = mission.mission_participants ?? [];
    if (participants.some((participant) => participant.user_id === userId)) {
      return { ok: false, message: "你已经认领过这个任务。" };
    }

    const nextRole = getNextRole(participants);
    const serviceSupabase = createSupabaseServiceRoleClient();
    const { error } = await serviceSupabase.from("mission_participants").insert({
      mission_id: missionId,
      user_id: userId,
      role: nextRole
    });

    if (error) {
      if (isUniqueClaimRace(error.message) && attempt === 0) {
        continue;
      }

      return { ok: false, message: "认领失败，请刷新后重试。" };
    }

    if (nextRole === "owner" && mission.status === "open") {
      const { error: statusError } = await serviceSupabase.from("missions").update({ status: "claimed" }).eq("id", missionId).eq("status", "open");

      if (statusError) {
        return { ok: false, message: "认领成功，但任务状态更新失败，请联系部长。" };
      }
    }

    revalidatePath("/missions");
    revalidatePath(`/missions/${missionId}`);
    return { ok: true, message: `认领成功，你是${nextRole === "owner" ? "负责人" : nextRole === "deputy" ? "副负责人" : "参与者"}。` };
  }

  return { ok: false, message: "有人同时认领了这个任务，请刷新后再试。" };
}

export async function cancelMissionClaim(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const missionId = String(formData.get("missionId") ?? "");
  const userId = await getCurrentUserId();

  if (!missionId) {
    return { ok: false, message: "任务不存在。" };
  }

  const mission = await loadMissionForAction(missionId);

  if (!mission) {
    return { ok: false, message: "任务不存在。" };
  }

  if (mission.cancelled || !mutableClaimStatuses.includes(mission.status)) {
    return { ok: false, message: "当前任务不可取消认领。" };
  }

  const participants = sortParticipants(mission.mission_participants);
  const currentParticipant = participants.find((participant) => participant.user_id === userId);

  if (!currentParticipant) {
    return { ok: false, message: "你还没有认领这个任务。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { error: deleteError } = await serviceSupabase.from("mission_participants").delete().eq("id", currentParticipant.id).eq("user_id", userId);

  if (deleteError) {
    return { ok: false, message: "取消失败，请刷新后重试。" };
  }

  if (currentParticipant.role === "owner") {
    const deputy = participants.find((participant) => participant.role === "deputy");

    if (deputy) {
      const { error: promoteError } = await serviceSupabase.from("mission_participants").update({ role: "owner" }).eq("id", deputy.id);

      if (promoteError) {
        return { ok: false, message: "取消成功，但副负责人升级失败，请联系部长。" };
      }
    } else {
      const remaining = participants.filter((participant) => participant.id !== currentParticipant.id);
      if (remaining.length === 0) {
        const { error: statusError } = await serviceSupabase.from("missions").update({ status: "open" }).eq("id", missionId).eq("status", "claimed");

        if (statusError) {
          return { ok: false, message: "取消成功，但任务状态更新失败，请联系部长。" };
        }
      }
    }
  }

  revalidatePath("/missions");
  revalidatePath(`/missions/${missionId}`);
  return { ok: true, message: "已取消认领。" };
}

export async function submitMissionProof(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const missionId = String(formData.get("missionId") ?? "");
  const userId = await getCurrentUserId();

  if (!missionId) {
    return { ok: false, message: "任务不存在。" };
  }

  const mission = await loadMissionForAction(missionId);

  if (!mission) {
    return { ok: false, message: "任务不存在。" };
  }

  if (mission.cancelled || mission.status !== "claimed") {
    return { ok: false, message: "当前任务不可提交。" };
  }

  const participants = mission.mission_participants ?? [];
  if (!participants.some((participant) => participant.user_id === userId)) {
    return { ok: false, message: "只有任务参与者可以提交证明。" };
  }

  const checklistDone = normalizeBooleanList(formData.get("checklistDone"), getChecklistLength(mission.checklist));
  const photoUrls = normalizeStringList(formData.get("photoUrls"));
  const noteValue = formData.get("note");
  const note = typeof noteValue === "string" && noteValue.trim() ? noteValue.trim() : null;
  const serviceSupabase = createSupabaseServiceRoleClient();

  const { error: submissionError } = await serviceSupabase.from("submissions").insert({
    mission_id: missionId,
    submitted_by: userId,
    checklist_done: checklistDone,
    photo_urls: photoUrls,
    note
  });

  if (submissionError) {
    return { ok: false, message: "提交失败，请稍后重试。" };
  }

  const { error: statusError } = await serviceSupabase.from("missions").update({ status: "submitted", review_note: null, reviewed_by: null, reviewed_at: null }).eq("id", missionId).eq("status", "claimed");

  if (statusError) {
    return { ok: false, message: "证明已保存，但任务状态更新失败，请联系部长。" };
  }

  revalidatePath("/missions");
  revalidatePath(`/missions/${missionId}`);
  return { ok: true, message: "已提交，等待部长审核。" };
}

export async function approveMission(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const missionId = String(formData.get("missionId") ?? "");
  const reviewerId = await requireAdminUserId();

  if (!missionId) {
    return { ok: false, message: "任务不存在。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { data: mission, error: missionError } = await serviceSupabase
    .from("missions")
    .select(
      `
      id,
      status,
      points,
      mission_participants (
        user_id,
        role
      )
    `
    )
    .eq("id", missionId)
    .maybeSingle();

  if (missionError || !mission) {
    return { ok: false, message: "任务不存在。" };
  }

  if (mission.status !== "submitted") {
    return { ok: false, message: "只有待审核任务可以通过。" };
  }

  const { count, error: countError } = await serviceSupabase.from("point_logs").select("id", { count: "exact", head: true }).eq("mission_id", missionId);

  if (countError) {
    return { ok: false, message: "检查积分记录失败。" };
  }

  if ((count ?? 0) === 0) {
    const participants = (mission.mission_participants ?? []) as Array<{ user_id: string; role: ParticipantRole }>;
    const pointRows = participants.map((participant) => ({
      user_id: participant.user_id,
      mission_id: missionId,
      role: participant.role,
      points: calculateAwardPoints(Number(mission.points), participant.role)
    }));

    if (pointRows.length > 0) {
      const { error: pointsError } = await serviceSupabase.from("point_logs").insert(pointRows);

      if (pointsError) {
        return { ok: false, message: "积分发放失败，请重试。" };
      }
    }
  }

  const { error: updateError } = await serviceSupabase
    .from("missions")
    .update({
      status: "approved",
      review_note: null,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", missionId)
    .eq("status", "submitted");

  if (updateError) {
    return { ok: false, message: "审核通过失败，请刷新后重试。" };
  }

  revalidatePath("/review");
  revalidatePath("/missions");
  revalidatePath(`/missions/${missionId}`);
  return { ok: true, message: "已审核通过并发放积分。" };
}

export async function rejectMission(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const missionId = String(formData.get("missionId") ?? "");
  const noteValue = formData.get("reviewNote");
  const reviewNote = typeof noteValue === "string" ? noteValue.trim() : "";
  const reviewerId = await requireAdminUserId();

  if (!missionId) {
    return { ok: false, message: "任务不存在。" };
  }

  if (!reviewNote) {
    return { ok: false, message: "请填写驳回理由。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { error } = await serviceSupabase
    .from("missions")
    .update({
      status: "claimed",
      review_note: reviewNote,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", missionId)
    .eq("status", "submitted");

  if (error) {
    return { ok: false, message: "驳回失败，请刷新后重试。" };
  }

  revalidatePath("/review");
  revalidatePath("/missions");
  revalidatePath(`/missions/${missionId}`);
  return { ok: true, message: "已驳回，任务退回已认领状态。" };
}

export async function createMissionTemplate(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const adminId = await requireAdminUserId();
  const title = normalizeText(formData.get("title"));
  const category = normalizeCategory(formData.get("category"));
  const defaultLocation = normalizeNullableText(formData.get("defaultLocation"));
  const defaultPoints = normalizePoints(formData.get("defaultPoints"));
  const checklist = normalizeChecklistText(formData.get("checklist"));

  if (!title || !category || defaultPoints === null) {
    return { ok: false, message: "请填写标题、分类和有效积分。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { error } = await serviceSupabase.from("mission_templates").insert({
    title,
    category,
    default_location: defaultLocation,
    default_points: defaultPoints,
    checklist,
    created_by: adminId
  });

  if (error) {
    return { ok: false, message: "模板创建失败，请稍后重试。" };
  }

  revalidatePath("/templates");
  return { ok: true, message: "模板已创建。" };
}

export async function updateMissionTemplate(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdminUserId();
  const templateId = normalizeText(formData.get("templateId"));
  const title = normalizeText(formData.get("title"));
  const category = normalizeCategory(formData.get("category"));
  const defaultLocation = normalizeNullableText(formData.get("defaultLocation"));
  const defaultPoints = normalizePoints(formData.get("defaultPoints"));
  const checklist = normalizeChecklistText(formData.get("checklist"));

  if (!templateId || !title || !category || defaultPoints === null) {
    return { ok: false, message: "请填写标题、分类和有效积分。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { error } = await serviceSupabase
    .from("mission_templates")
    .update({
      title,
      category,
      default_location: defaultLocation,
      default_points: defaultPoints,
      checklist
    })
    .eq("id", templateId);

  if (error) {
    return { ok: false, message: "模板更新失败，请稍后重试。" };
  }

  revalidatePath("/templates");
  return { ok: true, message: "模板已更新。" };
}

export async function deleteMissionTemplate(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdminUserId();
  const templateId = normalizeText(formData.get("templateId"));

  if (!templateId) {
    return { ok: false, message: "模板不存在。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { error } = await serviceSupabase.from("mission_templates").delete().eq("id", templateId);

  if (error) {
    return { ok: false, message: "模板删除失败，请稍后重试。" };
  }

  revalidatePath("/templates");
  return { ok: true, message: "模板已删除。" };
}

export async function createMissionFromTemplate(_previousState: ActionState, formData: FormData): Promise<ActionState> {
  const adminId = await requireAdminUserId();
  const templateId = normalizeText(formData.get("templateId"));
  const titleOverride = normalizeNullableText(formData.get("title"));
  const locationOverride = normalizeNullableText(formData.get("location"));
  const pointsOverride = normalizePoints(formData.get("points"));
  const eventTime = normalizeEventTime(formData.get("eventTime"));

  if (!templateId) {
    return { ok: false, message: "请选择模板。" };
  }

  const serviceSupabase = createSupabaseServiceRoleClient();
  const { data: template, error: templateError } = await serviceSupabase
    .from("mission_templates")
    .select("id, title, category, default_location, default_points, checklist")
    .eq("id", templateId)
    .maybeSingle();

  if (templateError || !template) {
    return { ok: false, message: "模板不存在。" };
  }

  const { data: mission, error } = await serviceSupabase
    .from("missions")
    .insert({
      template_id: template.id,
      title: titleOverride ?? template.title,
      category: template.category,
      event_time: eventTime,
      location: locationOverride ?? template.default_location,
      points: pointsOverride ?? template.default_points,
      checklist: template.checklist,
      status: "open",
      created_by: adminId
    })
    .select("id")
    .single();

  if (error || !mission) {
    return { ok: false, message: "任务发布失败，请稍后重试。" };
  }

  revalidatePath("/templates");
  revalidatePath("/missions");
  redirect(`/missions/${mission.id}`);
}
