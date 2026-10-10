import { NextResponse } from "next/server";
import { normaliseCode } from "@/lib/certificates";

/** The verify form's target: tidies the code and opens its result page. */
export function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("code") ?? "";
  const code = normaliseCode(raw);
  return NextResponse.redirect(new URL(code ? `/verify/${encodeURIComponent(code)}` : "/verify", request.url), 303);
}
