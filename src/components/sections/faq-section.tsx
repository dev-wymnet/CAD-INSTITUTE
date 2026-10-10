import { getFaqs, type FaqTopic } from "@/lib/data";
import { Faq } from "./faq";

/** A page's FAQs, edited in the dashboard (Website → FAQs); nothing when the list is empty. */
export async function FaqSection({ topic, title }: { topic: FaqTopic; title?: string }) {
  const items = await getFaqs(topic);
  return items.length ? <Faq items={items} title={title} /> : null;
}
