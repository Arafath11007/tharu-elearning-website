import Link from "next/link";
import { LogoMark } from "./icons";
import { SiteNav } from "./site-nav";

export function SiteHeader({ name }: { name: string }) {
  return (
    <header className="site-header by-market">
      <div className="page">
        <Link href="/" className="logo"><LogoMark />{name}</Link>
        <SiteNav />
      </div>
    </header>
  );
}
