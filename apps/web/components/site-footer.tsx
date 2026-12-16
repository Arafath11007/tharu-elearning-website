import Link from "next/link";
import type { Profile } from "@/lib/api/client";

const LINKS = [
  ["/courses", "Courses"], ["/about", "About"], ["/contact", "Contact"],
  ["/disclaimer", "Disclaimer"], ["/privacy", "Privacy"], ["/terms", "Terms"], ["/refunds", "Refunds"],
] as const;

export function SiteFooter({ site }: { site: Profile["site"] }) {
  return (
    <footer className="on-ink bg-ink text-paper">
      <div className="page pt-12 pb-8 lg:pt-18">
        <p className="font-display text-2xl font-bold">{site.site_name}</p>
        <p className="mt-1 text-ink-muted-inv">{site.tagline}</p>
        <p className="read mt-8">{site.short_disclaimer}</p>
        <nav aria-label="Footer" className="mt-8 border-t border-rule-inv pt-4">
          <ul className="grid grid-cols-2 max-[20rem]:grid-cols-[auto_auto] max-[20rem]:justify-between lg:flex lg:gap-8">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="type-ui inline-flex min-h-11 items-center text-link-inv hover:text-paper">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="type-small mt-4 text-ink-muted-inv">© {new Date().getFullYear()} {site.site_name}</p>
      </div>
    </footer>
  );
}
