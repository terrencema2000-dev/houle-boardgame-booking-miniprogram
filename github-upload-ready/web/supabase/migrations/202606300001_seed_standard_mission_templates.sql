-- S7 standard mission templates.
-- Safe to run repeatedly. Inserts only when a matching title/category template does not exist.
-- Requires at least one public.users row with role = 'admin' because mission_templates.created_by is required.

with admin_user as (
  select id
  from public.users
  where role = 'admin'
  order by created_at asc
  limit 1
)
insert into public.mission_templates (
  title,
  category,
  default_location,
  default_points,
  checklist,
  created_by
)
select
  'KTV',
  'ktv'::public.mission_category,
  null,
  20,
  '[
    "宿舍群发活动通知",
    "氛围灯提前充电",
    "检查麦克风电池，不够就拆下来充电（充电仓在 KTV 放电脑的桌子上）",
    "采购冰块、零食、软饮（小票拍照留存）",
    "取氛围灯和电脑到场地",
    "搬桌子、摆放氛围灯",
    "摆好软饮、备好塑料杯",
    "打开制冰机",
    "调试电脑软件、投影、音响",
    "备好垃圾袋",
    "布置完成后先拍照，再叫大家下来",
    "人气最旺时拍一张现场照片（留证）",
    "收拾垃圾、桌椅还原",
    "氛围灯回收",
    "购物小票照片发到部长邮箱"
  ]'::jsonb,
  admin_user.id
from admin_user
where not exists (
  select 1
  from public.mission_templates
  where title = 'KTV'
    and category = 'ktv'::public.mission_category
);

with admin_user as (
  select id
  from public.users
  where role = 'admin'
  order by created_at asc
  limit 1
)
insert into public.mission_templates (
  title,
  category,
  default_location,
  default_points,
  checklist,
  created_by
)
select
  '桌游',
  'boardgame'::public.mission_category,
  null,
  10,
  '[
    "宿舍群发活动通知",
    "氛围灯提前充电",
    "摆放氛围灯",
    "备好塑料杯，每桌一瓶大软饮",
    "人气最旺时拍一张现场照片（留证）",
    "氛围灯回收"
  ]'::jsonb,
  admin_user.id
from admin_user
where not exists (
  select 1
  from public.mission_templates
  where title = '桌游'
    and category = 'boardgame'::public.mission_category
);
