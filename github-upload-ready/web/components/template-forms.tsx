"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createMissionFromTemplate, createMissionTemplate, deleteMissionTemplate, updateMissionTemplate } from "@/lib/missions/actions";
import { categoryLabels } from "@/lib/missions/format";
import type { MissionCategory, MissionTemplate } from "@/lib/missions/types";

const initialState = {
  ok: true,
  message: " "
};

const categoryOptions: Array<{ value: MissionCategory; label: string }> = [
  { value: "ktv", label: categoryLabels.ktv },
  { value: "boardgame", label: categoryLabels.boardgame },
  { value: "chore", label: categoryLabels.chore }
];

function SubmitButton({ children, variant = "primary" }: { children: string; variant?: "primary" | "secondary" | "danger" }) {
  const status = useFormStatus();
  const className =
    variant === "primary"
      ? "inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
      : variant === "danger"
        ? "inline-flex w-full items-center justify-center rounded-lg border border-red-200 px-4 py-3 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-70"
        : "inline-flex w-full items-center justify-center rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70";

  return (
    <button type="submit" disabled={status.pending} className={className}>
      {status.pending ? "处理中..." : children}
    </button>
  );
}

function StateMessage({ state }: { state: typeof initialState }) {
  return <p className={`min-h-5 text-sm ${state.ok ? "text-slate-600" : "text-red-600"}`}>{state.message}</p>;
}

function TextInput({
  label,
  name,
  defaultValue,
  type = "text",
  placeholder
}: {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-amber-200"
      />
    </label>
  );
}

function CategorySelect({ defaultValue }: { defaultValue?: MissionCategory }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">分类</span>
      <select
        name="category"
        defaultValue={defaultValue ?? "boardgame"}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-amber-200"
      >
        {categoryOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ChecklistTextArea({ defaultValue }: { defaultValue?: string[] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">Checklist</span>
      <textarea
        name="checklist"
        rows={6}
        defaultValue={(defaultValue ?? []).join("\n")}
        placeholder="每行一个检查项"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-amber-200"
      />
    </label>
  );
}

export function TemplateCreateForm() {
  const [state, action] = useFormState(createMissionTemplate, initialState);

  return (
    <form action={action} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">新建模板</h2>
      <div className="mt-4 grid gap-3">
        <TextInput label="标题" name="title" placeholder="例如：清洁值日" />
        <CategorySelect />
        <TextInput label="默认地点" name="defaultLocation" placeholder="可留空" />
        <TextInput label="默认积分" name="defaultPoints" type="number" defaultValue={10} />
        <ChecklistTextArea />
        <SubmitButton>创建模板</SubmitButton>
        <StateMessage state={state} />
      </div>
    </form>
  );
}

export function TemplateCard({ template }: { template: MissionTemplate }) {
  const [publishState, publishAction] = useFormState(createMissionFromTemplate, initialState);
  const [editState, editAction] = useFormState(updateMissionTemplate, initialState);
  const [deleteState, deleteAction] = useFormState(deleteMissionTemplate, initialState);

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-amber-700">{categoryLabels[template.category]}</p>
          <h2 className="mt-1 text-lg font-semibold leading-7 text-slate-900">{template.title}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {template.default_location ?? "默认地点待定"} · {template.default_points} 分
          </p>
        </div>
        <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">{template.checklist.length} 项</span>
      </div>

      <form action={publishAction} className="mt-5 rounded-lg bg-slate-50 p-3">
        <input type="hidden" name="templateId" value={template.id} />
        <h3 className="text-sm font-semibold text-slate-900">从模板发布任务</h3>
        <div className="mt-3 grid gap-3">
          <TextInput label="任务标题" name="title" defaultValue={template.title} />
          <TextInput label="活动时间" name="eventTime" type="datetime-local" />
          <TextInput label="地点" name="location" defaultValue={template.default_location} placeholder="可沿用默认地点" />
          <TextInput label="积分" name="points" type="number" defaultValue={template.default_points} />
          <SubmitButton>发布任务</SubmitButton>
          <StateMessage state={publishState} />
        </div>
      </form>

      <details className="mt-4 rounded-lg border border-slate-200 px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium text-slate-700">编辑模板</summary>
        <form action={editAction} className="mt-4 grid gap-3">
          <input type="hidden" name="templateId" value={template.id} />
          <TextInput label="标题" name="title" defaultValue={template.title} />
          <CategorySelect defaultValue={template.category} />
          <TextInput label="默认地点" name="defaultLocation" defaultValue={template.default_location} />
          <TextInput label="默认积分" name="defaultPoints" type="number" defaultValue={template.default_points} />
          <ChecklistTextArea defaultValue={template.checklist} />
          <SubmitButton variant="secondary">保存模板</SubmitButton>
          <StateMessage state={editState} />
        </form>
      </details>

      <form action={deleteAction} className="mt-3">
        <input type="hidden" name="templateId" value={template.id} />
        <SubmitButton variant="danger">删除模板</SubmitButton>
        <StateMessage state={deleteState} />
      </form>
    </article>
  );
}
