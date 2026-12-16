"use client";

import { PageError } from "@/components/page-error";
import { InstrumentSans, display, heading } from "./fonts";
import "./globals.css";

/** Replaces the layout, which needs the API too. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN" className={`${display.variable} ${heading.variable} ${InstrumentSans.variable}`}>
      <body>
        <title>This page did not load</title>
        <main><PageError retry={retry} /></main>
      </body>
    </html>
  );
}
