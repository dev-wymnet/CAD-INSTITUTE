import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Dashboard gate: refreshes the Supabase session cookie on every dashboard
 * request and sends signed-out visitors to the login page (background data
 * requests get a 401 instead). Roles and permissions are checked by each page
 * and action, and again by the database's row-level security.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublicPage = path === "/dashboard/login" || path === "/dashboard/setup";

  const redirectTo = (target: string) => {
    const res = NextResponse.redirect(new URL(target, request.url));
    for (const cookie of response.cookies.getAll()) res.cookies.set(cookie);
    return res;
  };

  if (!user && !isPublicPage) {
    if (path.startsWith("/dashboard/api/")) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    return redirectTo(`/dashboard/login?next=${encodeURIComponent(path + request.nextUrl.search)}`);
  }
  if (user && path === "/dashboard/login") return redirectTo("/dashboard");
  return response;
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*"],
};
