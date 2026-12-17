import type { ReactNode } from "react";

export function DisclosureIcon() {
  return (
    <svg className="disclosure-icon flex-none" width="20" height="20" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" focusable="false">
      <line x1="3" y1="8" x2="13" y2="8" />
      <line x1="8" y1="3" x2="8" y2="13" />
    </svg>
  );
}

/** A native disclosure, so it works without JavaScript. */
export function Disclosure({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <details className={className}>
      <summary className="type-ui flex min-h-11 w-fit items-center gap-3 text-ink hover:text-ink-up">
        <DisclosureIcon />
        {title}
      </summary>
      <div className="fade-open pt-4">{children}</div>
    </details>
  );
}
