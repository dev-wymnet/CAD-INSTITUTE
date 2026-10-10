"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

/**
 * A thin bar across the top of the screen while the page a dashboard link
 * leads to is on its way (pages are built per person on the server, so this
 * can take a moment on a slow connection). Rendered inside every dashboard link.
 */
export function NavProgress() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<span className="dnav-progress" aria-hidden="true" />, document.body) : null;
}
