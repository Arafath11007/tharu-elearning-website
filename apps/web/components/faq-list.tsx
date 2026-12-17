import type { Faq } from "@/lib/api/client";
import { paragraphs } from "@/lib/format";
import { DisclosureIcon } from "./disclosure";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <ul className="border-b border-line">
      {faqs.map((faq, index) => (
        <li key={faq.slug} className="border-t border-line">
          <details open={index === 0}>
            <summary className="group flex min-h-16 items-center justify-between gap-4 py-4">
              <h3 className="type-question min-w-0 decoration-2 underline-offset-[0.2em] group-hover:underline">{faq.question}</h3>
              <DisclosureIcon />
            </summary>
            <div className="fade-open max-w-[62ch] space-y-4 pr-12 pb-7 max-[16rem]:pr-0">
              {paragraphs(faq.answer).map((text, index) => <p key={index}>{text}</p>)}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
