import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

/** Browser client with the staff member's session, used for direct file uploads. */
export const supabaseBrowser = () => createBrowserClient(supabaseUrl(), supabaseKey());
