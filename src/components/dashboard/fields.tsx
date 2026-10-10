"use client";

import { useContext, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FileText, Film, ImagePlus, Loader2, Search, Upload, X } from "lucide-react";
import { documentTypes, imageTypes, upload, videoTypes } from "@/lib/dashboard/upload";
import type { Option } from "@/lib/dashboard/options";
import { DirtyContext } from "./dirty";

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url);
const isYouTube = (url: string) => /youtube\.com|youtu\.be/.test(url);

/** A photo or video: paste a link, or upload a file to the media library. */
export function MediaField({
  id,
  name,
  defaultValue,
  folder,
  kind = "image",
  invalid,
  describedBy,
}: {
  id: string;
  name: string;
  defaultValue: string;
  folder: string;
  kind?: "image" | "video";
  invalid?: boolean;
  describedBy?: string;
}) {
  const [url, setUrlState] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const markDirty = useContext(DirtyContext);
  const allowed = kind === "video" ? videoTypes : imageTypes;
  const setUrl = (value: string) => {
    setUrlState(value);
    markDirty();
  };

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setUrl(await upload("media", folder, file, allowed));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="dmedia">
      <div className="dmedia__thumb" aria-hidden="true">
        {url && kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" />
        ) : url && isVideo(url) ? (
          <video src={url} muted preload="metadata" />
        ) : (
          <div className="dmedia__empty">{kind === "video" ? <Film /> : <ImagePlus />}</div>
        )}
      </div>
      <div className="dmedia__controls">
        <input
          id={id}
          name={name}
          className="dinput"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={kind === "video" ? "Upload, or paste a YouTube link" : "Upload, or paste an image link"}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
        <div className="dinline">
          <button type="button" className="dbtn dbtn--ghost dbtn--sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
            {busy ? "Uploading…" : kind === "video" ? "Upload video" : "Upload photo"}
          </button>
          {url && (
            <button type="button" className="dbtn dbtn--ghost dbtn--sm" onClick={() => setUrl("")}>
              Remove
            </button>
          )}
          {url && kind === "video" && isYouTube(url) && <span className="dfield__help">YouTube video</span>}
        </div>
        <input ref={fileRef} type="file" hidden accept={allowed.join(",")} onChange={(e) => onFile(e.target.files?.[0])} />
        {error && (
          <p className="dfield__error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/** Several photos (project gallery), in order. Stored as a JSON list in a hidden input. */
export function GalleryField({ name, defaultValue, folder }: { name: string; defaultValue: string; folder: string }) {
  const [items, setItemsState] = useState<string[]>(() => {
    try {
      const list = JSON.parse(defaultValue || "[]");
      return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const markDirty = useContext(DirtyContext);
  const setItems = (update: (prev: string[]) => string[]) => {
    setItemsState(update);
    markDirty();
  };

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files);
    try {
      for (const [i, file] of list.entries()) {
        setBusy(`Uploading ${i + 1} of ${list.length}…`);
        const url = await upload("media", folder, file, imageTypes);
        setItems((prev) => [...prev, url]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const move = (index: number, by: number) =>
    setItems((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(next.length, index + by)), 0, item);
      return next;
    });

  return (
    <div className="dgallery-field">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.length > 0 && (
        <ol className="dgallery">
          {items.map((src, i) => (
            <li key={src} className="dgallery__item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}`} />
              <div className="dgallery__tools">
                <button type="button" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Move photo ${i + 1} later`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                  <ChevronRight aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setItems((prev) => prev.filter((x) => x !== src))}>
                  <X aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div>
        <button type="button" className="dbtn dbtn--ghost dbtn--sm" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
          {busy ?? "Add photos"}
        </button>
      </div>
      <input ref={fileRef} type="file" hidden multiple accept={imageTypes.join(",")} onChange={(e) => onFiles(e.target.files)} />
      {error && (
        <p className="dfield__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Accreditation evidence: uploaded to the private "evidence" bucket (administrators only). */
export function EvidenceField({ name, defaultValue, viewUrl }: { name: string; defaultValue: string; viewUrl: string | null }) {
  const [path, setPathState] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const markDirty = useContext(DirtyContext);
  const setPath = (value: string) => {
    setPathState(value);
    markDirty();
  };

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setPath(await upload("evidence", "accreditation", file, documentTypes));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="dgallery-field">
      <input type="hidden" name={name} value={path} />
      <div className="dinline">
        <FileText aria-hidden="true" width={18} height={18} />
        <span>{path ? path.split("/").pop() : "No document uploaded"}</span>
        {path && path === defaultValue && viewUrl && (
          <a href={viewUrl} target="_blank" rel="noopener noreferrer" className="dlink">
            Open
          </a>
        )}
      </div>
      <div className="dinline">
        <button type="button" className="dbtn dbtn--ghost dbtn--sm" onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
          {busy ? "Uploading…" : path ? "Replace document" : "Upload document"}
        </button>
        {path && (
          <button type="button" className="dbtn dbtn--ghost dbtn--sm" onClick={() => setPath("")}>
            Remove
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" hidden accept={documentTypes.join(",")} onChange={(e) => onFile(e.target.files?.[0])} />
      {error && (
        <p className="dfield__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Search-as-you-type picker for long lists (learners, enrolments, cohorts).
 * The chosen value goes in a hidden input; choices come from
 * /dashboard/api/options, which applies the person's permissions.
 */
export function RelationPicker({
  id,
  name,
  resourceKey,
  initial,
  required,
  invalid,
  describedBy,
  disabled,
  onPick,
}: {
  id: string;
  name: string;
  resourceKey: string;
  initial: Option | null;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
  onPick?: (option: Option | null) => void;
}) {
  const [selected, setSelected] = useState<Option | null>(initial);
  const [editing, setEditing] = useState(!initial);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  function search(q: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const n = ++request.current;
      setLoading(true);
      setFailed(false);
      try {
        const res = await fetch(`/dashboard/api/options?${new URLSearchParams({ resource: resourceKey, field: name, q })}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Option[];
        if (n === request.current) {
          setResults(data);
          setActive(data.length ? 0 : -1);
        }
      } catch {
        if (n === request.current) {
          setResults([]);
          setFailed(true);
        }
      } finally {
        if (n === request.current) setLoading(false);
      }
    }, 220);
  }

  function pick(option: Option | null) {
    setSelected(option);
    setEditing(!option);
    setOpen(false);
    setQuery("");
    onPick?.(option);
  }

  return (
    <div className="dpick">
      <input type="hidden" name={name} value={selected?.value ?? ""} />
      {selected && !editing ? (
        <div className="dpick__chosen">
          <span>{selected.label}</span>
          {!disabled && (
            <span className="dinline">
              <button
                type="button"
                className="dbtn dbtn--ghost dbtn--sm"
                onClick={() => {
                  setEditing(true);
                  setOpen(true);
                  search("");
                  setTimeout(() => inputRef.current?.focus(), 0);
                }}
              >
                Change
              </button>
              {!required && (
                <button type="button" className="dbtn dbtn--ghost dbtn--sm" onClick={() => pick(null)}>
                  Clear
                </button>
              )}
            </span>
          )}
        </div>
      ) : (
        <div className="dpick__box">
          <Search aria-hidden="true" className="dpick__icon" />
          <input
            ref={inputRef}
            id={id}
            className="dinput"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            placeholder="Type to search…"
            autoComplete="off"
            disabled={disabled}
            value={query}
            onFocus={() => {
              setOpen(true);
              if (!results.length) search(query);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              search(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setOpen(true);
                setActive((a) => Math.min(results.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                if (open && results[active]) {
                  e.preventDefault();
                  pick(results[active]);
                }
              } else if (e.key === "Escape") {
                setOpen(false);
                if (selected) setEditing(false);
              }
            }}
          />
          {open && (
            <ul id={listId} role="listbox" className="dpick__list">
              {loading && results.length === 0 && <li className="dpick__note">Searching…</li>}
              {failed && <li className="dpick__note">Couldn&apos;t search. Check your connection.</li>}
              {!loading && !failed && results.length === 0 && <li className="dpick__note">{query ? "Nothing matches." : "Nothing to choose yet."}</li>}
              {results.map((o, i) => (
                <li
                  key={o.value}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className="dpick__option"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(o);
                  }}
                  onMouseEnter={() => setActive(i)}
                >
                  {o.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
