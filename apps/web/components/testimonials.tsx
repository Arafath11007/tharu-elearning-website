import type { Testimonial } from "@/lib/api/client";

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (!items.length) return null;
  return (
    <section className="section page" aria-labelledby="testimonials-title">
      <h2 id="testimonials-title" className="type-section">What students say</h2>
      <ul className="read mt-8 space-y-12">
        {items.map((item, index) => (
          <li key={index}>
            <blockquote className="type-lead">{item.quote}</blockquote>
            <p className="type-small mt-3 text-ink-muted">
              {item.author_name}{item.course_title ? `, ${item.course_title}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
