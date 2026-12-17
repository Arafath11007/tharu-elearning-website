"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/courses", "Courses"], ["/about", "About"]] as const;

export function SiteNav() {
  const path = usePathname();
  const current = (href: string) => (path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined);
  return (
    <nav aria-label="Main">
      {LINKS.map(([href, label]) => <Link key={href} href={href} aria-current={current(href)}>{label}</Link>)}
      <Link href="/contact" className="button" aria-current={current("/contact")} aria-label="Ask a question">
        Ask<span className="hidden md:inline">&nbsp;a question</span>
      </Link>
    </nav>
  );
}
