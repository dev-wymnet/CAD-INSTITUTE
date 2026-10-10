"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { imageTypes, upload, videoTypes } from "@/lib/dashboard/upload";

/** Upload photos or videos straight into the media library (photos are shrunk first). */
export function MediaUploader() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const problems: string[] = [];
    for (const [i, file] of list.entries()) {
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      try {
        await upload("media", "library", file, [...imageTypes, ...videoTypes]);
      } catch (e) {
        problems.push(e instanceof Error ? e.message : `${file.name}: upload failed`);
      }
    }
    setErrors(problems);
    setBusy(null);
    if (ref.current) ref.current.value = "";
    router.refresh();
  }

  return (
    <div className="dinline">
      <button type="button" className="dbtn dbtn--accent" onClick={() => ref.current?.click()} disabled={Boolean(busy)}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
        {busy ?? "Upload photos or videos"}
      </button>
      <input ref={ref} type="file" hidden multiple accept={[...imageTypes, ...videoTypes].join(",")} onChange={(e) => onFiles(e.target.files)} />
      {errors.length > 0 && (
        <div className="dfield__error" role="alert">
          {errors.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </div>
      )}
    </div>
  );
}
