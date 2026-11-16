import { getFaqs, type FaqTopic } from "@/lib/data";
import { Faq, type FaqItem } from "./faq";

/**
 * A page's FAQs, edited in the dashboard (Website → FAQs), after any
 * page-specific questions passed in `first`; nothing when the list is empty.
 */
export async function FaqSection({ topic, title, first = [] }: { topic: FaqTopic; title?: string; first?: FaqItem[] }) {
  const shared = await getFaqs(topic);
  const items = [...first, ...shared.filter((s) => !first.some((f) => f.q === s.q))];
  return items.length ? <Faq items={items} title={title} /> : null;
}
