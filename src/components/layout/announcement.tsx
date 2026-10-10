"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, X } from "lucide-react";

const KEY = "cad-announcement-closed";

/** A short id for the message, so closing it hides only this announcement. */
const idOf = (text: string) => {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return String(h);
};

/**
 * The site-wide announcement (dashboard → Settings → Announcement). Slides up
 * in the bottom corner, clear of the WhatsApp button, without moving the page;
 * once closed it stays closed for that message.
 */
export function Announcement({ text, link }: { text: string; link: string | null }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let closed = false;
    try {
      closed = localStorage.getItem(KEY) === idOf(text);
    } catch {
      // storage blocked (private mode): just show it
    }
    if (closed) return;
    const t = setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(t);
  }, [text]);

  if (!show) return null;
  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, idOf(text));
    } catch {
      // ignore
    }
  };
  const external = link ? /^https?:\/\//.test(link) : false;

  return (
    <aside className="announce" aria-label="Announcement">
      <Megaphone className="announce__icon" aria-hidden="true" />
      <p className="announce__text">
        {text}
        {link &&
          (external ? (
            <a href={link} className="announce__link" target="_blank" rel="noopener noreferrer" onClick={close}>
              Learn more
            </a>
          ) : (
            <Link href={link} className="announce__link" onClick={close}>
              Learn more
            </Link>
          ))}
      </p>
      <button type="button" className="announce__close" aria-label="Close announcement" onClick={close}>
        <X aria-hidden="true" />
      </button>
    </aside>
  );
}
