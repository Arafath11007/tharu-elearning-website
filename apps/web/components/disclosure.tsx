import type { ReactNode } from "react";

export function DisclosureIcon() {
  return (
    <svg className="disclosure-icon flex-none" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
      <line x1="1" y1="8" x2="15" y2="8" />
      <line x1="8" y1="1" x2="8" y2="15" />
    </svg>
  );
}

/** A native disclosure, so it works without JavaScript. */
export function Disclosure({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <details className={className}>
      <summary className="type-ui flex min-h-11 w-fit items-center gap-3 text-cobalt hover:text-cobalt-deep">
        <DisclosureIcon />
        {title}
      </summary>
      <div className="fade-open pt-4">{children}</div>
    </details>
  );
}
