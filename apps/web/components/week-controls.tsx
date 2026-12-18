"use client";

import { useEffect, useState } from "react";

const weeksIn = (list: string) => [...document.querySelectorAll<HTMLDetailsElement>(`#${list} > details`)];

/** Opens a week from a link to it, here or from another page, and puts the focus on it. */
export function openWeek(id: string) {
  const week = document.getElementById(id);
  if (!(week instanceof HTMLDetailsElement)) return;
  week.open = true;
  week.scrollIntoView({ block: "start" });
  week.querySelector("summary")?.focus({ preventScroll: true });
}

export function OpenAllWeeks({ list }: { list: string }) {
  const [all, setAll] = useState(false);
  useEffect(() => {
    if (location.hash) openWeek(location.hash.slice(1));
    const weeks = weeksIn(list);
    const check = () => setAll(weeks.every((week) => week.open));
    for (const week of weeks) week.addEventListener("toggle", check);
    return () => {
      for (const week of weeks) week.removeEventListener("toggle", check);
    };
  }, [list]);
  return (
    <button
      type="button" className="text-button standalone needs-js mt-4"
      onClick={() => {
        for (const week of weeksIn(list)) week.open = !all;
      }}
    >
      {all ? "Close all weeks" : "Open all weeks"}
    </button>
  );
}
