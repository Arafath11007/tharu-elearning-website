import type { Faq } from "@/lib/api/client";
import { paragraphs } from "@/lib/format";
import { DisclosureIcon } from "./disclosure";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <ul className="border-b border-rule">
      {faqs.map((faq) => (
        <li key={faq.slug} className="border-t border-rule">
          <details>
            <summary className="flex min-h-14 items-start justify-between gap-6 py-4 hover:bg-cobalt-wash">
              <h3 className="type-item min-w-0">{faq.question}</h3>
              <span className="pt-1.5"><DisclosureIcon /></span>
            </summary>
            <div className="fade-open read space-y-4 pb-6">
              {paragraphs(faq.answer).map((text, index) => <p key={index}>{text}</p>)}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
