import { ImageResponse } from "next/og";
import { site } from "@/content/site";
import { pointAt, rng, routeTraces } from "@/lib/circuit";

// Share image for social media and messaging apps (brief §15): the homepage
// hero's circuit board with a few lit signals, behind the name and headline.
export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const W = 1200;
const H = 630;

/** The circuit board as an SVG: traces, pads, and some signals mid-flight. */
function board() {
  const traces = routeTraces(W, H, 30, 110);
  const pick = rng(21);
  const lines = traces.map((t) => `<polyline points="${t.pts.map(([x, y]) => `${x},${y}`).join(" ")}"/>`).join("");
  const pads = traces
    .flatMap((t) => [t.pts[0], t.pts[t.pts.length - 1]])
    .map(([x, y]) => `<circle class="pad" cx="${x}" cy="${y}" r="3.2"/>`)
    .join("");
  // signals: only on the right two thirds, where no text sits
  const lit = traces
    .filter((t) => t.pts[0][0] > 430 && t.total > 120)
    .filter(() => pick() < 0.45)
    .slice(0, 14)
    .map((t) => {
      const head = 40 + pick() * (t.total - 40);
      const pts = [];
      for (let d = Math.max(0, head - 130); d <= head; d += 8) pts.push(pointAt(t, d));
      const [hx, hy] = pointAt(t, head);
      return `<polyline class="sig" points="${pts.map(([x, y]) => `${x},${y}`).join(" ")}"/><circle class="glow" cx="${hx}" cy="${hy}" r="26"/><circle class="dot" cx="${hx}" cy="${hy}" r="3.5"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><radialGradient id="glow"><stop offset="0" stop-color="#2dd4bf" stop-opacity="0.95"/><stop offset="0.5" stop-color="#2dd4bf" stop-opacity="0.25"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></radialGradient>
<style>polyline{fill:none;stroke:#2dd4bf;stroke-opacity:.26;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}.pad{fill:#0a1730;stroke:#2dd4bf;stroke-opacity:.5;stroke-width:1.4}.glow{fill:url(#glow)}.dot{fill:#ffffff}.sig{stroke-opacity:1;stroke-width:3}</style></defs>
${lines}${pads}${lit}</svg>`;
}

/** Inter, the site's typeface (pinned release); the default font is used if it can't be fetched. */
async function inter(weight: 400 | 700) {
  try {
    const res = await fetch(`https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-${weight}-normal.woff`);
    return res.ok ? { name: "Inter", data: await res.arrayBuffer(), weight, style: "normal" as const } : null;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const fonts = (await Promise.all([inter(400), inter(700)])).filter((f) => f !== null);
  const svg = `data:image/svg+xml;utf8,${encodeURIComponent(board())}`;
  return new ImageResponse(
    (
      <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: "#0a1730", color: "#ffffff", fontFamily: "Inter" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og, not a page */}
        <img src={svg} width={W} height={H} alt="" style={{ position: "absolute", inset: 0 }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage: "linear-gradient(90deg, #0a1730 0%, rgba(10,23,48,0.96) 40%, rgba(10,23,48,0.35) 72%, rgba(10,23,48,0) 100%)",
          }}
        />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>
            <div style={{ position: "relative", display: "flex", width: 34, height: 34, background: "#2dd4bf" }}>
              <div style={{ position: "absolute", right: 0, bottom: 0, width: 15, height: 15, background: "#0a1730" }} />
            </div>
            {site.name}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 26, maxWidth: 760 }}>
            <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.06, letterSpacing: -2 }}>{site.headline}</div>
            <div style={{ fontSize: 27, color: "#a6b3c4", whiteSpace: "nowrap" }}>ND Computer Science · Artificial Intelligence · Cybersecurity</div>
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 600, color: "#2dd4bf" }}>{site.tagline}</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
