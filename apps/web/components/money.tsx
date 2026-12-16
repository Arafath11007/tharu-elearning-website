import { money } from "@/lib/format";

/** Set in the heading cut, which has the rupee sign. */
export function Money({ amount, currency, digits }: { amount: number; currency: string; digits?: number }) {
  return <span className="tabular font-heading leading-none font-semibold">{money(amount, currency, digits)}</span>;
}
