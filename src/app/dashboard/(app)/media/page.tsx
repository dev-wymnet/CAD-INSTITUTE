import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { Film } from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { canEdit } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { deleteMedia } from "@/lib/dashboard/actions/misc";
import { ConfirmButton, CopyButton } from "@/components/dashboard/controls";
import { MediaUploader } from "@/components/dashboard/media-uploader";
import { Empty, Flash, PageHead, shortDate } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Photos & videos" };

type FileItem = { path: string; name: string; size: number; created: string; url: string; video: boolean; folder: string };

const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 * 1024
    ? `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
    : bytes >= 1024 * 1024
      ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const FREE_PLAN_BYTES = 1024 * 1024 * 1024;

export default async function MediaPage({ searchParams }: PageProps<"/dashboard/media">) {
  const staff = await requireAccess("media");
  const editable = canEdit(staff.access, "media");
  const sp = await searchParams;
  const folderFilter = typeof sp.folder === "string" ? sp.folder : "";
  const supabase = await supabaseServer();
  const bucket = supabase.storage.from("media");

  // Uploads are grouped in folders (library, bootcamps, products…); list each.
  const { data: top, error } = await bucket.list("", { limit: 100, sortBy: { column: "name", order: "asc" } });
  const folders = (top ?? []).filter((x) => !x.id).map((x) => x.name);
  const lists = await Promise.all(
    folders.map(async (f) => {
      const items = [];
      for (let offset = 0; offset < 5000; offset += 1000) {
        const { data } = await bucket.list(f, { limit: 1000, offset, sortBy: { column: "created_at", order: "desc" } });
        items.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return { f, items };
    }),
  );
  const all: FileItem[] = lists
    .flatMap(({ f, items }) =>
      items
        .filter((x) => x.id && !x.name.startsWith("."))
        .map((x) => {
          const path = `${f}/${x.name}`;
          return {
            path,
            folder: f,
            name: x.name.replace(/^\d+-([a-z0-9]{6}-)?/, ""),
            size: Number(x.metadata?.size ?? 0),
            created: x.created_at ?? "",
            url: bucket.getPublicUrl(path).data.publicUrl,
            video: String(x.metadata?.mimetype ?? "").startsWith("video/"),
          };
        }),
    )
    .sort((a, b) => b.created.localeCompare(a.created));
  const used = all.reduce((s, f) => s + f.size, 0);
  const files = folderFilter ? all.filter((f) => f.folder === folderFilter) : all;

  return (
    <>
      {error && <Flash tone="error">Couldn&apos;t open the media library: {error.message}</Flash>}
      <PageHead
        title="Photos & videos"
        lead="Everything uploaded for the website, including photos added in forms. Copy a link to use a file anywhere. Photos are resized automatically when uploaded."
        actions={<MediaUploader />}
      />
      <div className="dtoolbar">
        <nav className="dtabs dtabs--inline" aria-label="Folders">
          <Link href="/dashboard/media" className="dtab" aria-current={!folderFilter ? "true" : undefined}>
            All
          </Link>
          {folders.map((f) => (
            <Link key={f} href={`/dashboard/media?folder=${encodeURIComponent(f)}`} className="dtab" aria-current={folderFilter === f ? "true" : undefined}>
              {f.replace(/-/g, " ")}
            </Link>
          ))}
        </nav>
        <span className="dtoolbar__count">
          {all.length} files · {sizeLabel(used)} used
          {used > FREE_PLAN_BYTES * 0.8 && " (close to the free plan's 1 GB: delete unused files or upgrade)"}
        </span>
      </div>
      {files.length === 0 ? (
        <Empty title="No uploads yet">
          <p>Upload photos of your labs, learners and projects, or demonstration videos (up to 50 MB each).</p>
        </Empty>
      ) : (
        <div className="dlib">
          {files.map((f) => (
            <figure key={f.path} className="dlib__item">
              <div className="dlib__thumb">
                {f.video ? (
                  <Film aria-hidden="true" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.url} alt="" loading="lazy" decoding="async" />
                )}
              </div>
              <figcaption className="dlib__meta">
                <span className="dlib__name" title={f.name}>
                  {f.name}
                </span>
                <span className="dmuted">
                  {sizeLabel(f.size)} · {shortDate(f.created)} · {f.folder}
                </span>
                <span className="dinline">
                  <CopyButton text={f.url} />
                  {editable && (
                    <ConfirmButton action={deleteMedia.bind(null, f.path)} confirm={`Delete ${f.name}? Pages still using it will show a missing picture.`}>
                      Delete
                    </ConfirmButton>
                  )}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
