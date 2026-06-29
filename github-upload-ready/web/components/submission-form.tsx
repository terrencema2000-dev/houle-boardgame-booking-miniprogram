"use client";

import { useMemo, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitMissionProof } from "@/lib/missions/actions";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

const initialState = {
  ok: true,
  message: " "
};

function SubmitButton({ disabled }: { disabled: boolean }) {
  const status = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || status.pending}
      className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {status.pending ? "提交中..." : "提交证明"}
    </button>
  );
}

export function SubmissionForm({
  missionId,
  userId,
  checklist
}: {
  missionId: string;
  userId: string;
  checklist: string[];
}) {
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const [state, action] = useFormState(submitMissionProof, initialState);
  const [checked, setChecked] = useState(() => checklist.map(() => false));
  const [photoPaths, setPhotoPaths] = useState<string[]>([]);
  const [uploadMessage, setUploadMessage] = useState(" ");
  const [uploading, setUploading] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) {
      return;
    }

    setUploading(true);
    setUploadMessage("上传中...");

    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const path = `${missionId}/${userId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage.from("mission-proofs").upload(path, file, {
        cacheControl: "3600",
        upsert: false
      });

      if (error) {
        setUploading(false);
        setUploadMessage(error.message);
        return;
      }

      uploaded.push(path);
    }

    setPhotoPaths((current) => [...current, ...uploaded]);
    setUploadMessage(`已上传 ${uploaded.length} 张照片。`);
    setUploading(false);
  }

  return (
    <form action={action} className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <input type="hidden" name="missionId" value={missionId} />
      <input type="hidden" name="checklistDone" value={JSON.stringify(checked)} />
      <input type="hidden" name="photoUrls" value={JSON.stringify(photoPaths)} />

      <div>
        <h3 className="text-sm font-semibold text-slate-900">提交证明</h3>
        <p className="mt-1 text-sm text-slate-600">勾选完成项，上传照片后提交给部长审核。</p>
      </div>

      {checklist.length > 0 ? (
        <div className="space-y-2">
          {checklist.map((item, index) => (
            <label key={item} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={checked[index]}
                onChange={(event) =>
                  setChecked((current) => current.map((value, currentIndex) => (currentIndex === index ? event.target.checked : value)))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      ) : null}

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">照片</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          multiple
          disabled={uploading}
          onChange={(event) => void handleFiles(event.target.files)}
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
        />
        <p className={`mt-2 min-h-5 text-sm ${uploadMessage.includes("失败") || uploadMessage.includes("violates") ? "text-red-600" : "text-slate-600"}`}>
          {photoPaths.length > 0 ? `已准备提交 ${photoPaths.length} 张照片。` : uploadMessage}
        </p>
      </label>

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">备注</span>
        <textarea
          name="note"
          rows={3}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-amber-200"
          placeholder="补充说明，可留空"
        />
      </label>

      <SubmitButton disabled={uploading} />
      <p className={`min-h-5 text-sm ${state.ok ? "text-slate-600" : "text-red-600"}`}>{state.message}</p>
    </form>
  );
}
