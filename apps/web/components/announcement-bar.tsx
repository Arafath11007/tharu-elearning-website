"use client";

import Link from "next/link";
import type { Profile } from "@/lib/api/client";
import { DISMISSED } from "@/lib/boot";
import { Cross } from "./icons";

type Props = { announcement: NonNullable<Profile["announcement"]> };

/** A bar closed on an earlier visit is hidden by the boot script before anything is painted. New text shows again. */
export function AnnouncementBar({ announcement: { text, link_label, link_path } }: Props) {
  function dismiss() {
    document.documentElement.dataset.announcement = "dismissed";
    try {
      localStorage.setItem(DISMISSED, text);
    } catch {
      // Storage is blocked, so the bar comes back on the next page load.
    }
    document.querySelector<HTMLElement>(".site-header .logo")?.focus();
  }
  return (
    <div className="announcement by-market" role="region" aria-label="Announcement">
      <p>{text}{link_label && link_path ? <> <Link href={link_path}>{link_label}</Link></> : null}</p>
      <button type="button" className="needs-js" aria-label="Dismiss announcement" onClick={dismiss}><Cross /></button>
    </div>
  );
}
