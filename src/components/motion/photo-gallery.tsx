"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const CircularGallery = dynamic(() => import("@/components/reactbits/CircularGallery"), { ssr: false });

export type GalleryPhoto = { image: string; text: string };

function canRunWebGL() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Drag-to-browse curved photo gallery (React Bits CircularGallery). It mounts
 * only near the viewport; with reduced motion, Data Saver or no WebGL it is a
 * plain swipeable row of photos instead.
 */
export function PhotoGallery({ photos, label, textColor = "#ffffff" }: { photos: GalleryPhoto[]; label: string; textColor?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"idle" | "live" | "static">("idle");
  const [near, setNear] = useState(false);
  const [font, setFont] = useState("");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMode((m) => (m === "idle" ? (canRunWebGL() ? "live" : "static") : m));
          setFont((f) => f || `600 30px ${getComputedStyle(document.body).fontFamily}`);
        }
        setNear(entry.isIntersecting);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="pgallery" role="region" aria-label={label}>
      {mode === "live" && near && font && (
        <CircularGallery items={photos} bend={2.2} textColor={textColor} borderRadius={0.05} font={font} scrollEase={0.05} drift={0.025} />
      )}
      {mode === "static" && (
        <div className="pgallery__static">
          {photos.map((p) => (
            <figure key={p.image + p.text}>
              <div className="pgallery__img">
                <Image src={p.image} alt="" fill sizes="(min-width: 768px) 420px, 80vw" className="photo" />
              </div>
              <figcaption>{p.text}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
