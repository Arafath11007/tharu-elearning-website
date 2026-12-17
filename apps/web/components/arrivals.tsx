"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";

/**
 * Marks each `data-once` drawing when it scrolls into view. The starting states in app/motion.css apply only after this
 * has run, so without it, or with reduced motion, every drawing is simply finished.
 */
export function Arrivals() {
  const path = usePathname();
  useLayoutEffect(() => {
    // The boot script waits for this before it decides that the site's scripts have failed.
    document.documentElement.dataset.scripts = "run";
  }, []);
  useLayoutEffect(() => {
    if (!("IntersectionObserver" in window) || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const seen = (drawing: Element) => drawing.setAttribute("data-seen", "");
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen(target);
        observer.unobserve(target);
      }
    }, { threshold: 0.35 });
    for (const drawing of document.querySelectorAll("[data-once]")) {
      // Anything already on screen stays finished.
      if (drawing.getBoundingClientRect().top < innerHeight) seen(drawing);
      else observer.observe(drawing);
    }
    document.documentElement.setAttribute("data-motion", "");
    return () => observer.disconnect();
  }, [path]);
  return null;
}
