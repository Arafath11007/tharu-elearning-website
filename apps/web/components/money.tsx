import { money } from "@/lib/format";

export function Money({ amount, currency }: { amount: number; currency: string }) {
  return <span>{money(amount, currency)}</span>;
}
