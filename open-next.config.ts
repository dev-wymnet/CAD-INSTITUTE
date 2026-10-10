// Cloudflare build settings (OpenNext). Pages and `use cache` results are kept in
// Workers KV, and a second KV namespace records when the dashboard refreshed
// content, so saved changes appear on the live site without a redeploy (KV can
// take up to about a minute to update everywhere). Once R2 is enabled on the Cloudflare
// account, switch to "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache"
// with an R2 binding named NEXT_INC_CACHE_R2_BUCKET.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import kvNextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/kv-next-tag-cache";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: kvNextTagCache,
});
