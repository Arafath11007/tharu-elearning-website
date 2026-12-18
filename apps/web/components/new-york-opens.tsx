"use client";

import { noBreak } from "@/lib/format";
import { marketDay } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";

/** When New York opens in India: 8 pm in winter, 7 pm in summer. Before JavaScript runs it is the time on the day the page was made. */
export function NewYorkOpens({ renderedAt }: { renderedAt: number }) {
  return noBreak(marketDay(useNow() ?? renderedAt).us.opens);
}
