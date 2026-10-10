"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { fillTemplate, whatsappFor } from "@/lib/dashboard/whatsapp";

export type Template = { id: string; title: string; body: string };

/** WhatsApp the person, optionally starting from a reply template. */
export function WhatsAppReply({ phone, templates, vars }: { phone: string | null; templates: Template[]; vars: Record<string, string> }) {
  const [choice, setChoice] = useState("");
  const [copied, setCopied] = useState(false);
  const template = templates.find((t) => t.id === choice);
  const text = template ? fillTemplate(template.body, vars) : "";
  const href = whatsappFor(phone, text || undefined);
  if (!href) return null;

  return (
    <div className="dwa">
      {templates.length > 0 && (
        <select className="dinput dinput--sm" value={choice} onChange={(e) => setChoice(e.target.value)} aria-label="Start from a reply template">
          <option value="">No template</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      )}
      <a href={href} target="_blank" rel="noopener noreferrer" className="dbtn dbtn--accent dbtn--sm">
        <MessageCircle aria-hidden="true" /> WhatsApp
      </a>
      {text && (
        <button
          type="button"
          className="dbtn dbtn--ghost dbtn--sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              window.prompt("Copy this message:", text);
            }
          }}
        >
          {copied ? "Copied" : "Copy text"}
        </button>
      )}
      {text && <p className="dwa__preview">{text}</p>}
    </div>
  );
}
