"use client";

import { supabaseBrowser } from "@/lib/supabase/browser";

/*
 * Uploads from the dashboard go straight from the browser to Supabase Storage
 * (the staff member's own session; storage rules check their role). Photos
 * are shrunk first: a 6 MB phone photo becomes a few hundred KB, which saves
 * mobile data, storage space and page weight on the website.
 */

export const MAX_UPLOAD_MB = 50;
const MAX_SIDE = 2000;

export const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
export const videoTypes = ["video/mp4", "video/webm"];
export const documentTypes = ["application/pdf", "image/jpeg", "image/png"];

const safeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "file";

const extension: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "application/pdf": "pdf",
};

/** Scales large JPEG/PNG/WebP photos down (keeps the original if that isn't smaller). */
export async function shrinkImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 400 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    // PNGs may be transparent: WebP keeps that; photos become JPEG.
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
    if (!blob || blob.type !== type || blob.size >= file.size) return file;
    return new File([blob], `${safeName(file.name)}.${extension[type]}`, { type });
  } catch {
    return file;
  }
}

function friendlyUploadError(message: string, file: File) {
  if (/row-level|policy|unauthori[sz]ed|403/i.test(message)) return "Your role can't upload files here.";
  if (/mime|type/i.test(message)) return `${file.name}: this file type isn't supported. Use JPG, PNG or WebP photos, MP4 videos or PDF documents.`;
  if (/size|too large|exceeded/i.test(message)) return `${file.name} is too large (the limit is ${MAX_UPLOAD_MB} MB).`;
  if (/duplicate|exists/i.test(message)) return "A file with that name was just uploaded. Try again.";
  return message;
}

/**
 * Uploads one file and returns its public URL (media) or storage path
 * (private evidence).
 */
export async function upload(bucket: "media" | "evidence", folder: string, original: File, allowed: string[]) {
  if (!allowed.includes(original.type)) {
    throw new Error(`${original.name}: this file type isn't supported here. Use ${allowed.map((t) => extension[t]?.toUpperCase()).filter(Boolean).join(", ")}.`);
  }
  const file = original.type.startsWith("image/") ? await shrinkImage(original) : original;
  const limit = bucket === "evidence" ? 20 : MAX_UPLOAD_MB;
  if (file.size > limit * 1024 * 1024) throw new Error(`${original.name} is over ${limit} MB. Compress it or upload a shorter clip.`);

  const supabase = supabaseBrowser();
  const random = Math.random().toString(36).slice(2, 8);
  const path = `${folder}/${Date.now()}-${random}-${safeName(file.name)}.${extension[file.type] ?? "bin"}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error(friendlyUploadError(error.message, file));
  return bucket === "media" ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : path;
}
