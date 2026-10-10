/**
 * Applies supabase/setup.sql to the database in SUPABASE_DB_URL (.env.local).
 *
 *   pnpm db:setup
 *
 * Optional: you can paste supabase/setup.sql into the Supabase SQL editor
 * instead. Either way is safe to repeat.
 */
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error(
    "SUPABASE_DB_URL is not set in .env.local.\n" +
      "Either add it (Supabase → Project Settings → Database → Connection string → URI)\n" +
      "or paste supabase/setup.sql into Supabase → SQL Editor and press Run.",
  );
  process.exit(1);
}

const sql = readFileSync(new URL("../supabase/setup.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query(sql);
  const { rows } = await client.query(
    "select (select count(*) from public.programmes) as programmes, (select count(*) from public.bootcamps) as bootcamps",
  );
  console.log(`Database ready: ${rows[0].programmes} programmes, ${rows[0].bootcamps} bootcamps.`);
} catch (error) {
  console.error("Setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
