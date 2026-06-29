-- S2 sample missions for read-only Mission Board / Mission Detail review.
-- Run this in Supabase SQL Editor after S0 migration and after creating one admin profile.

with admin_user as (
  select id
  from public.users
  where role = 'admin'
  order by created_at
  limit 1
),
sample_missions as (
  select *
  from (
    values
      (
        'S2 示例 · 周六 KTV 场地准备',
        'ktv'::public.mission_category,
        now() + interval '2 days',
        '活动室 201',
        12,
        '["确认预约", "检查麦克风", "结束后整理房间"]'::jsonb,
        'open'::public.mission_status
      ),
      (
        'S2 示例 · 桌游夜主持',
        'boardgame'::public.mission_category,
        now() + interval '4 days',
        '公共大厅',
        16,
        '["挑选桌游", "讲解规则", "记录参与人数"]'::jsonb,
        'claimed'::public.mission_status
      ),
      (
        'S2 示例 · 采购饮用水',
        'chore'::public.mission_category,
        now() + interval '1 day',
        '学校便利店',
        8,
        '["确认数量", "拍照留存小票", "搬到活动室"]'::jsonb,
        'submitted'::public.mission_status
      ),
      (
        'S2 示例 · KTV 活动复盘',
        'ktv'::public.mission_category,
        now() - interval '3 days',
        '线上',
        10,
        '["整理照片", "记录问题", "提交总结"]'::jsonb,
        'approved'::public.mission_status
      ),
      (
        'S2 示例 · 桌游库存清点',
        'boardgame'::public.mission_category,
        now() + interval '7 days',
        '储物柜',
        6,
        '["清点缺件", "更新清单"]'::jsonb,
        'draft'::public.mission_status
      ),
      (
        'S2 示例 · 临时布置任务归档',
        'chore'::public.mission_category,
        now() - interval '10 days',
        '礼堂',
        14,
        '["布置舞台", "归还物资"]'::jsonb,
        'archived'::public.mission_status
      )
  ) as samples(title, category, event_time, location, points, checklist, status)
),
inserted_missions as (
  insert into public.missions (
    title,
    category,
    event_time,
    location,
    points,
    checklist,
    status,
    cancelled,
    created_by
  )
  select
    sample_missions.title,
    sample_missions.category,
    sample_missions.event_time,
    sample_missions.location,
    sample_missions.points,
    sample_missions.checklist,
    sample_missions.status,
    false,
    admin_user.id
  from sample_missions
  cross join admin_user
  where not exists (
    select 1
    from public.missions
    where missions.title = sample_missions.title
  )
  returning id, status
)
insert into public.mission_participants (mission_id, user_id, role)
select inserted_missions.id, admin_user.id, 'owner'::public.mission_participant_role
from inserted_missions
cross join admin_user
where inserted_missions.status in ('claimed', 'submitted', 'approved', 'archived')
on conflict do nothing;
