import Link from "next/link";
import { SiteNav } from "./site-nav";

export function SiteHeader({ name }: { name: string }) {
  return (
    <header className="page relative flex min-h-14 flex-wrap items-center justify-between gap-x-6 lg:min-h-18">
      <Link href="/" className="inline-flex min-h-11 items-center font-display text-2xl font-bold text-ink no-underline hover:text-ink">
        {name}
      </Link>
      <SiteNav />
    </header>
  );
}
