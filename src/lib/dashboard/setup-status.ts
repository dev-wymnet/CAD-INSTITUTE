import "server-only";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * The database structure this code expects (public.app_meta "schema_version",
 * set at the end of supabase/migrations/20261010000300_security.sql). Raise
 * both together when a new migration changes the structure.
 */
export const SCHEMA_VERSION = 2;

export type SetupStatus = "missing-keys" | "no-database" | "outdated" | "no-admin" | "ready";

/** Where the first-run setup stands: keys present, tables created and current, first admin made. */
export async function getSetupStatus(): Promise<SetupStatus> {
  // Always checked per request: the build machine may not have the server key,
  // and its answer must not be baked into the sign-in and set-up pages.
  await connection();
  const admin = supabaseAdmin();
  if (!admin) return "missing-keys";
  const { count, error } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if (error) return "no-database";
  const version = await databaseVersion();
  if (version !== null && version < SCHEMA_VERSION) return "outdated";
  return (count ?? 0) > 0 ? "ready" : "no-admin";
}

/**
 * The schema version the database reports: 0 when it predates versioning
 * (no app_meta table or row), null when it couldn't be checked just now (a
 * passing network or database hiccup shouldn't look like "out of date").
 */
export async function databaseVersion(): Promise<number | null> {
  const admin = supabaseAdmin();
  if (!admin) return null;
  const { data, error } = await admin.from("app_meta").select("value").eq("key", "schema_version").maybeSingle();
  if (error) return ["PGRST205", "42P01"].includes(error.code ?? "") ? 0 : null;
  return data ? Number(data.value) || 0 : 0;
}
