// Cloudflare build settings (OpenNext). Pages and `use cache` results are kept in
// R2; the D1 tag cache records when the dashboard refreshed content, so saved
// changes appear on the live site without a redeploy.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: d1NextTagCache,
});
