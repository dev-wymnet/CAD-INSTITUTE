import NextLink from "next/link";
import type { ComponentProps } from "react";
import { NavProgress } from "./nav-progress";

/**
 * Links inside the dashboard. Every dashboard page is per person and per
 * request, so prefetching them in the background (Next's default) would only
 * cost server work and sign-in checks: ~25 per page view from the menu alone.
 * Instead, a bar at the top of the screen shows the next page is loading.
 */
export default function Link({ children, ...props }: ComponentProps<typeof NextLink>) {
  return (
    <NextLink prefetch={false} {...props}>
      {children}
      <NavProgress />
    </NextLink>
  );
}
