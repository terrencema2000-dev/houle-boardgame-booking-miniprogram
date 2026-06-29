import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile() {
  const envPath = resolve(process.cwd(), ".env.local");
  const content = readFileSync(envPath, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, equalsIndex).trim();
    const value = trimmed
      .slice(equalsIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    process.env[key] = value;
  }
}

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(18, 30, 0, 0);
  return date.toISOString();
}

loadEnvFile();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in web/.env.local.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

const { data: admin, error: adminError } = await supabase
  .from("users")
  .select("id, name")
  .eq("role", "admin")
  .limit(1)
  .maybeSingle();

if (adminError) {
  throw adminError;
}

if (!admin) {
  throw new Error("No admin profile found in public.users. Create one before seeding missions.");
}

const samples = [
  {
    title: "S2 示例 · 周六 KTV 场地准备",
    category: "ktv",
    event_time: addDays(2),
    location: "活动室 201",
    points: 12,
    checklist: ["确认预约", "检查麦克风", "结束后整理房间"],
    status: "open"
  },
  {
    title: "S2 示例 · 桌游夜主持",
    category: "boardgame",
    event_time: addDays(4),
    location: "公共大厅",
    points: 16,
    checklist: ["挑选桌游", "讲解规则", "记录参与人数"],
    status: "claimed"
  },
  {
    title: "S2 示例 · 采购饮用水",
    category: "chore",
    event_time: addDays(1),
    location: "学校便利店",
    points: 8,
    checklist: ["确认数量", "拍照留存小票", "搬到活动室"],
    status: "submitted"
  },
  {
    title: "S2 示例 · KTV 活动复盘",
    category: "ktv",
    event_time: addDays(-3),
    location: "线上",
    points: 10,
    checklist: ["整理照片", "记录问题", "提交总结"],
    status: "approved"
  },
  {
    title: "S2 示例 · 桌游库存清点",
    category: "boardgame",
    event_time: addDays(7),
    location: "储物柜",
    points: 6,
    checklist: ["清点缺件", "更新清单"],
    status: "draft"
  },
  {
    title: "S2 示例 · 临时布置任务归档",
    category: "chore",
    event_time: addDays(-10),
    location: "礼堂",
    points: 14,
    checklist: ["布置舞台", "归还物资"],
    status: "archived"
  }
];

const { data: existing, error: existingError } = await supabase
  .from("missions")
  .select("id, title")
  .in(
    "title",
    samples.map((sample) => sample.title)
  );

if (existingError) {
  throw existingError;
}

const existingTitles = new Set((existing ?? []).map((mission) => mission.title));
const missionsToInsert = samples
  .filter((sample) => !existingTitles.has(sample.title))
  .map((sample) => ({
    ...sample,
    cancelled: false,
    created_by: admin.id
  }));

if (missionsToInsert.length === 0) {
  console.log("S2 sample missions already exist. Nothing to insert.");
  process.exit(0);
}

const { data: insertedMissions, error: insertError } = await supabase
  .from("missions")
  .insert(missionsToInsert)
  .select("id, title, status");

if (insertError) {
  throw insertError;
}

const participantRows = (insertedMissions ?? [])
  .filter((mission) => ["claimed", "submitted", "approved", "archived"].includes(mission.status))
  .map((mission) => ({
    mission_id: mission.id,
    user_id: admin.id,
    role: "owner"
  }));

if (participantRows.length > 0) {
  const { error: participantError } = await supabase.from("mission_participants").insert(participantRows);
  if (participantError) {
    throw participantError;
  }
}

console.log(`Inserted ${insertedMissions?.length ?? 0} S2 sample missions as ${admin.name}.`);
