"use client";

import { useEffect, useRef } from "react";
import { pointAt, rng, routeTraces, type Trace } from "@/lib/circuit";

/*
 * Homepage hero background: a circuit board whose traces carry bright signal
 * pulses, and pads that flash when a signal arrives ("from sensors to networks").
 * Plain 2D canvas, no WebGL, so it is cheap enough for phones:
 * - two canvases: the board is drawn once (again only on resize); each frame
 *   redraws just the moving signals on a transparent layer above it
 * - phones get fewer traces and signals at 30fps and never react to touch;
 *   desktops (mouse) get 60fps and the board lights up around the pointer
 * - starts in idle time after first paint, pauses off-screen and in hidden tabs
 * - reduced motion or Data Saver: the board with a few lit signals, standing still
 */

const ACCENT = [61, 220, 255] as const;
const rgba = (a: number) => `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${a})`;

type Pulse = { trace: Trace; pos: number; speed: number; trail: number; wait: number; bright: boolean };
type Ping = { x: number; y: number; t: number };

/** A soft round glow, drawn once and stamped wherever a signal is. */
function glowSprite(radius: number, dpr: number) {
  const size = Math.ceil(radius * 2 * dpr);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.18, rgba(0.95));
  grad.addColorStop(0.45, rgba(0.28));
  grad.addColorStop(1, rgba(0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function CircuitSignals({ className }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const boardCanvas = boardRef.current;
    const liveCanvas = liveRef.current;
    if (!el || !boardCanvas || !liveCanvas) return;
    const board = boardCanvas.getContext("2d");
    const live = liveCanvas.getContext("2d");
    if (!board || !live) return;

    const desktop = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 992px)").matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean(nav.connection?.saveData);
    const fps = desktop ? 60 : 30;
    const dpr = Math.min(window.devicePixelRatio || 1, desktop ? 1.5 : 2);

    let w = 0;
    let h = 0;
    let traces: Trace[] = [];
    let pulses: Pulse[] = [];
    let pings: Ping[] = [];
    let head: HTMLCanvasElement;
    let halo: HTMLCanvasElement;
    const rand = rng(7);

    const spawn = (p?: Pulse): Pulse => {
      const trace = traces[Math.floor(rand() * traces.length)];
      const next = p ?? ({} as Pulse);
      next.trace = trace;
      next.pos = 0;
      next.speed = (desktop ? 200 : 160) + rand() * 200;
      next.trail = 110 + rand() * 110;
      next.wait = rand() * 0.6;
      next.bright = rand() < 0.22;
      return next;
    };

    const build = () => {
      const rect = el.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      for (const c of [boardCanvas, liveCanvas]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const cell = desktop ? 34 : 28;
      const area = (w * h) / (cell * cell);
      traces = routeTraces(w, h, cell, Math.round(area / (desktop ? 11 : 9)));
      head = glowSprite(desktop ? 20 : 17, dpr);
      halo = glowSprite(desktop ? 40 : 32, dpr);

      // the board: traces, then pads at both ends
      board.setTransform(dpr, 0, 0, dpr, 0, 0);
      board.clearRect(0, 0, w, h);
      board.lineCap = "round";
      board.lineJoin = "round";
      board.lineWidth = 1.3;
      board.strokeStyle = rgba(0.24);
      board.beginPath();
      for (const t of traces) {
        board.moveTo(t.pts[0][0], t.pts[0][1]);
        for (let i = 1; i < t.pts.length; i++) board.lineTo(t.pts[i][0], t.pts[i][1]);
      }
      board.stroke();
      board.lineWidth = 1.2;
      board.strokeStyle = rgba(0.45);
      board.fillStyle = "#0b1111";
      for (const t of traces) {
        for (const [x, y] of [t.pts[0], t.pts[t.pts.length - 1]]) {
          board.beginPath();
          board.arc(x, y, 3, 0, Math.PI * 2);
          board.fill();
          board.stroke();
        }
      }

      const count = Math.min(traces.length, desktop ? 30 : 16);
      pulses = Array.from({ length: count }, () => spawn());
      // start them part-way along, so the board is busy from the first frame
      for (const p of pulses) {
        p.pos = rand() * p.trace.total;
        p.wait = 0;
      }
      pings = [];
    };

    let pointer: [number, number] | null = null;

    const draw = (dt: number) => {
      live.setTransform(dpr, 0, 0, dpr, 0, 0);
      live.clearRect(0, 0, w, h);
      live.globalCompositeOperation = "lighter";

      // desktop: the board brightens around the pointer (stepped soft circle)
      if (pointer) {
        for (const [r, a] of [
          [220, 0.35],
          [140, 0.45],
          [70, 0.55],
        ] as const) {
          live.save();
          live.beginPath();
          live.arc(pointer[0], pointer[1], r, 0, Math.PI * 2);
          live.clip();
          live.globalAlpha = a;
          live.drawImage(boardCanvas, 0, 0, w, h);
          live.restore();
        }
      }

      live.lineCap = "round";
      live.lineJoin = "round";
      for (const p of pulses) {
        if (p.wait > 0) {
          p.wait -= dt;
          continue;
        }
        p.pos += p.speed * dt;
        const t = p.trace;
        if (p.pos - p.trail >= t.total) {
          const [x, y] = t.pts[t.pts.length - 1];
          pings.push({ x, y, t: 1 });
          spawn(p);
          continue;
        }
        const headPos = Math.min(p.pos, t.total);
        const tailPos = Math.max(0, p.pos - p.trail);
        const [hx, hy] = pointAt(t, headPos);
        const [tx, ty] = pointAt(t, tailPos);
        // the trail follows the trace through its bends: a soft wide glow, then a bright core
        live.beginPath();
        live.moveTo(tx, ty);
        let i = 1;
        while (i < t.pts.length && t.len[i] <= tailPos) i++;
        for (; i < t.pts.length && t.len[i] < headPos; i++) live.lineTo(t.pts[i][0], t.pts[i][1]);
        live.lineTo(hx, hy);
        const glow = live.createLinearGradient(tx, ty, hx, hy);
        glow.addColorStop(0, rgba(0));
        glow.addColorStop(1, rgba(p.bright ? 0.35 : 0.22));
        live.strokeStyle = glow;
        live.lineWidth = p.bright ? 9 : 6;
        live.stroke();
        const core = live.createLinearGradient(tx, ty, hx, hy);
        core.addColorStop(0, rgba(0));
        core.addColorStop(1, p.bright ? "rgba(235,252,255,1)" : rgba(1));
        live.strokeStyle = core;
        live.lineWidth = p.bright ? 2.8 : 2.2;
        live.stroke();
        if (p.pos < t.total) {
          const sprite = p.bright ? halo : head;
          const size = sprite.width / dpr;
          live.drawImage(sprite, hx - size / 2, hy - size / 2, size, size);
        }
      }

      // pads that just received a signal: a flash and an expanding ring
      live.lineWidth = 1.5;
      for (let i = pings.length - 1; i >= 0; i--) {
        const g = pings[i];
        g.t -= dt / 1.1;
        if (g.t <= 0) {
          pings.splice(i, 1);
          continue;
        }
        const s = halo.width / dpr;
        live.globalAlpha = g.t;
        live.drawImage(halo, g.x - s / 2, g.y - s / 2, s, s);
        live.strokeStyle = rgba(0.8 * g.t);
        live.beginPath();
        live.arc(g.x, g.y, 4 + (1 - g.t) * 30, 0, Math.PI * 2);
        live.stroke();
        live.globalAlpha = 1;
      }
      live.globalCompositeOperation = "source-over";
    };

    let raf = 0;
    let last = 0;
    let running = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const gap = now - last;
      if (gap < 1000 / fps - 2) return;
      last = now;
      draw(Math.min(gap / 1000, 0.05));
    };
    const start = () => {
      if (running || still) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    let onScreen = true;
    let started = false;
    const begin = () => {
      started = true;
      build();
      el.dataset.ready = "";
      if (still) {
        // a still picture: signals frozen part-way along their traces
        draw(0);
        return;
      }
      if (onScreen && !document.hidden) start();
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!started) return;
      if (onScreen && !document.hidden) start();
      else stop();
    });
    io.observe(el);

    const onVisibility = () => {
      if (!started) return;
      if (document.hidden) stop();
      else if (onScreen) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // rebuild when the width changes (a phone's address bar only changes the height)
    let lastWidth = 0;
    let resizeTimer = 0;
    const ro = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (!started || (width === lastWidth && Math.abs(height - h) < 120)) {
        lastWidth = width;
        return;
      }
      lastWidth = width;
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        if (still) draw(0);
      }, 150);
    });
    ro.observe(el);

    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      pointer = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? [x, y] : null;
    };
    if (desktop && !still) window.addEventListener("pointermove", onPointer, { passive: true });

    const idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(begin, { timeout: 1200 }) : window.setTimeout(begin, 300);

    return () => {
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      stop();
      io.disconnect();
      ro.disconnect();
      clearTimeout(resizeTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <div ref={wrap} className={className} aria-hidden="true">
      <canvas ref={boardRef} />
      <canvas ref={liveRef} />
    </div>
  );
}
