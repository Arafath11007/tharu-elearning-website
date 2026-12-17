import Link from "next/link";
import type { LegalText } from "@/content/legal";

export function LegalPage({ text }: { text: LegalText }) {
  return (
    <article className="page pt-10 pb-18 md:pt-18 md:pb-24">
      <div className="read">
        <p className="border-2 border-ink p-4 font-semibold">Draft text. Needs legal review before this site goes live.</p>
        <h1 className="type-title mt-10">{text.title}</h1>
        {text.sections.map((section) => (
          <section key={section.heading} id={section.id}>
            <h2 className="type-section mt-12 mb-4">{section.heading}</h2>
            {section.blocks.map((block, index) =>
              typeof block === "string" ? (
                <p key={index} className="mt-4">{withLink(block)}</p>
              ) : (
                <ul key={index} className="bullets mt-4">{block.map((item) => <li key={item}>{item}</li>)}</ul>
              ),
            )}
          </section>
        ))}
      </div>
    </article>
  );
}

/** The only markup in the text is a link, to a page here or on another site: [Disclaimer](/disclaimer) */
function withLink(text: string) {
  const match = text.match(/^(.*)\[([^\]]+)\]\((\/[a-z]+|https:[^)]+)\)(.*)$/);
  if (!match) return text;
  const [, before, label, href, after] = match;
  return <>{before}{href.startsWith("/") ? <Link href={href}>{label}</Link> : <a href={href} rel="noopener">{label}</a>}{after}</>;
}
