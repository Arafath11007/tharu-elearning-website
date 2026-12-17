import Link from "next/link";
import type { LegalText } from "@/content/legal";

const anchor = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function LegalPage({ text }: { text: LegalText }) {
  return (
    <article className="legal page">
      <h1>{text.title}</h1>
      <div className="max-w-[65ch]">
        <p className="rounded-press border-2 border-ink p-5 font-semibold">Draft text. Needs legal review before this site goes live.</p>
        {text.sections.map((section) => (
          <section key={section.heading} id={section.id ?? anchor(section.heading)}>
            <h2 className="type-item">{section.heading}</h2>
            {section.blocks.map((block, index) =>
              typeof block === "string" ? <p key={index}>{withLink(block)}</p> : <ul key={index}>{block.map((item) => <li key={item}>{item}</li>)}</ul>,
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
