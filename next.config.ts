import type { NextConfig } from "next";

// Photos uploaded in the dashboard are served from Supabase Storage.
const supabase = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // A separate build folder for test builds (e.g. NEXT_DIST_DIR=.next-e2e); normally .next.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  images: {
    remotePatterns: supabase
      ? [
          {
            protocol: supabase.protocol === "http:" ? "http" : "https",
            hostname: supabase.hostname,
            ...(supabase.port ? { port: supabase.port } : {}),
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  // Brief §16: baseline security headers on every response
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  experimental: {
    // Store the resumable page state uncompressed. On Cloudflare Workers the zlib
    // decompression Next uses for it fails ("Failed to parse postponed state"),
    // which left some signed-in dashboard pages stuck on "Loading…" after a refresh.
    disableResumeDataCacheCompression: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
