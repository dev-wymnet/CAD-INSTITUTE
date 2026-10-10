"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { cn } from "@/lib/utils";

/*
 * Animated hero backgrounds built on React Bits effects, with the things the
 * originals leave out:
 * - each effect is its own chunk, loaded only on pages that use it
 * - desktop-class devices only (wide screen with a mouse); phones, tablets,
 *   low-end machines, reduced motion, Data Saver and no WebGL get the static
 *   backdrop behind it instead
 * - mounted once, in idle time after it first comes near the viewport, then
 *   only paused (never torn down) when it scrolls away or the tab is hidden,
 *   so scrolling never creates a WebGL context or compiles a shader
 * - frames are capped and drawn below full resolution: per effect below,
 *   tuned on an integrated GPU (Threads at full settings drops to ~45fps)
 * - it fades in once mounted instead of popping
 */

type Effect = { load: ComponentType<Record<string, unknown>>; props: Record<string, unknown>; webgl: boolean };

const accent = "#3ddcff";
const violet = "#7970ff";

const effects = {
  rays: {
    load: dynamic(() => import("@/components/reactbits/LightRays"), { ssr: false }),
    props: { raysOrigin: "top-center", raysColor: accent, raysSpeed: 0.7, lightSpread: 0.85, rayLength: 1.7, fadeDistance: 1.1, followMouse: true, mouseInfluence: 0.08, noiseAmount: 0.06, distortion: 0.05, maxFps: 60, renderScale: 0.75 },
    webgl: true,
  },
  threads: {
    load: dynamic(() => import("@/components/reactbits/Threads"), { ssr: false }),
    props: { color: [0.24, 0.86, 1], amplitude: 1.1, distance: 0.1, enableMouseInteraction: true, maxFps: 30, renderScale: 0.6 },
    webgl: true,
  },
  dots: {
    load: dynamic(() => import("@/components/reactbits/DotGrid"), { ssr: false }),
    props: { dotSize: 4, gap: 28, baseColor: "#26383d", activeColor: accent, proximity: 140, shockRadius: 220, shockStrength: 4, resistance: 750, returnDuration: 1.5 },
    webgl: false,
  },
  scan: {
    load: dynamic(() => import("@/components/reactbits/GridScan"), { ssr: false }),
    props: { sensitivity: 0.55, lineThickness: 1, linesColor: "#1f3a40", gridScale: 0.1, scanColor: accent, scanOpacity: 0.4, enablePost: true, bloomIntensity: 0.6, chromaticAberration: 0.002, noiseIntensity: 0.01, maxFps: 60, renderScale: 0.75 },
    webgl: true,
  },
  aurora: {
    load: dynamic(() => import("@/components/reactbits/SoftAurora"), { ssr: false }),
    props: { color1: accent, color2: violet, brightness: 0.75, speed: 0.5, scale: 1.6, enableMouseInteraction: true, mouseInfluence: 0.2, maxFps: 30, renderScale: 0.5 },
    webgl: true,
  },
} satisfies Record<string, Effect>;

export type LiveBackgroundVariant = keyof typeof effects;

function canAnimate(webgl: boolean) {
  if (!window.matchMedia("(min-width: 992px) and (hover: hover) and (pointer: fine)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency || 8) < 4 || (nav.deviceMemory || 8) < 4) return false;
  if (!webgl) return true;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Runs `cb` when the browser is idle (or soon, where idle callbacks are missing). */
function whenIdle(cb: () => void) {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(cb, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(cb, 400);
  return () => clearTimeout(id);
}

export function LiveBackground({ variant, className }: { variant: LiveBackgroundVariant; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const effect: Effect = effects[variant];

  useEffect(() => {
    const el = ref.current;
    if (!el || !canAnimate(effect.webgl)) return;
    let cancelIdle: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting && !cancelIdle) cancelIdle = whenIdle(() => setMounted(true));
      },
      { rootMargin: "100px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelIdle?.();
    };
  }, [effect.webgl]);

  // Hero text and buttons sit above the effect, so effects that listen on
  // their own canvas never hear the pointer. Re-send pointer moves over the
  // hero to the canvas (they bubble to the effect's container too).
  const live = mounted && visible;
  useEffect(() => {
    const el = ref.current;
    if (!live || !el) return;
    let inside = false;
    const onMove = (e: PointerEvent) => {
      const canvas = el.querySelector("canvas");
      if (!canvas || e.target === canvas) return;
      const r = el.getBoundingClientRect();
      const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (over) canvas.dispatchEvent(new MouseEvent("mousemove", { clientX: e.clientX, clientY: e.clientY, bubbles: true }));
      else if (inside) {
        canvas.dispatchEvent(new MouseEvent("mouseleave"));
        canvas.parentElement?.dispatchEvent(new MouseEvent("mouseleave"));
      }
      inside = over;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [live]);

  const Effect = effect.load;
  return (
    <div ref={ref} className={cn("live-bg", className)} aria-hidden="true">
      {mounted && <Effect {...effect.props} paused={!visible} />}
    </div>
  );
}
