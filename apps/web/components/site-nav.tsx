"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/courses", "Courses"],
  ["/about", "About"],
  ["/contact", "Contact"],
] as const;

export function SiteNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap gap-x-6 lg:gap-x-8">
        {LINKS.map(([href, label]) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="type-ui inline-flex min-h-11 items-center text-ink no-underline hover:text-cobalt-deep hover:underline aria-[current=page]:underline aria-[current=page]:decoration-cobalt aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
