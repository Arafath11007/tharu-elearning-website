"use client";

import Link from "next/link";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { type Companies, type Company, type Market, groupTitle, MARKET_COPY, matchesCompany, ticker } from "@/lib/companies";
import { Cross } from "./icons";

type Props = { market: Market; companies: Companies; chosen: Company; own: boolean; onChoose: (market: Market, company: Company) => void; onClose: () => void };

const idOf = (company: Company) => `company-${company.symbol.replace(/\W/g, "-")}`;

export function CompanyPicker({ market, companies, chosen, own, onChoose, onClose }: Props) {
  const total = companies.india.length + companies.us.length;
  const all = [...companies.india, ...companies.us];
  const invented = all.filter(({ kind }) => kind === "sample").length;
  const intro = invented === all.length
    ? "Invented companies with invented prices, for learning to read a chart."
    : invented ? "Large, well-known companies, and invented ones with invented prices." : "Large, well-known companies.";
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  // Choosing a company can change `market` before this unmounts, which must not open the dialog again.
  const [openedOn] = useState(market);
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState<Company | null>(null);
  const [order, setOrder] = useState<Market[]>(["india", "us"]);

  const groups = order
    .map((side) => ({
      side, title: groupTitle(side, companies[side]), age: MARKET_COPY[side].age,
      found: companies[side].filter((company) => matchesCompany(company, typed)),
    }))
    .filter(({ found }) => found.length);
  const shown = groups.flatMap(({ side, found }) => found.map((company) => ({ side, company })));

  useEffect(() => {
    // On a phone the list is one column, so the market on screen comes first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (openedOn === "us" && matchMedia("(width < 48rem)").matches) setOrder(["us", "india"]);
    dialog.current?.showModal();
    // Focus in the field would open a phone's keyboard over the list.
    if (!matchMedia("(pointer: coarse)").matches) search.current?.focus();
  }, [openedOn]);

  function filter(text: string) {
    setTyped(text);
    const first = order.flatMap((side) => companies[side]).find((company) => matchesCompany(company, text));
    setActive(text.trim() && first ? first : null);
  }

  function choose(side: Market, company: Company) {
    dialog.current?.close();
    onChoose(side, company);
  }

  function onKeyDown(event: KeyboardEvent) {
    const at = shown.findIndex(({ company }) => company === active);
    if (event.key === "Enter") {
      event.preventDefault();
      if (at >= 0) choose(shown[at].side, shown[at].company);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? shown[(at + 1) % shown.length] : shown.at(at < 1 ? -1 : at - 1);
      if (!next) return;
      setActive(next.company);
      document.getElementById(idOf(next.company))?.scrollIntoView({ block: "nearest" });
    }
  }

  const count = shown.length === 1 ? "1 company" : shown.length ? `${shown.length} companies` : "No match";

  return (
    <dialog
      ref={dialog} className="company-list by-market" aria-labelledby="company-title" onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <div className="company-head">
        <div>
          <h2 id="company-title">Choose a company</h2>
          <button type="button" aria-label="Close the list" onClick={() => dialog.current?.close()}><Cross /></button>
        </div>
        <p className="type-small">
          {intro} They are
          examples to explore, not Rajesh&apos;s picks.{" "}
          {own ? null : <Link href="/privacy#market-chart" className="inline-block">What TradingView receives</Link>}
        </p>
        <input
          ref={search} type="text" role="combobox" aria-expanded="true" aria-controls="companies" aria-autocomplete="list"
          aria-activedescendant={active ? idOf(active) : undefined} aria-label="Search this list" placeholder="Search this list"
          autoComplete="off" spellCheck={false} enterKeyHint="search" value={typed}
          onChange={(event) => filter(event.target.value)} onKeyDown={onKeyDown}
        />
        <p className="sr-only" role="status">{typed ? count : ""}</p>
      </div>
      {/* A tab stop of its own, so a keyboard can scroll the list without choosing. */}
      <div className="company-scroll" role="group" aria-label="List of companies" tabIndex={0}>
        <div id="companies" role="listbox" aria-label="Companies">
          {groups.map(({ side, title, age, found }) => (
            <div key={side} role="group" aria-labelledby={`companies-${side}`}>
              <div id={`companies-${side}`} className="company-group">{title} <span>{!own ? age : companies[side][0]?.kind === "sample" ? "Invented prices" : "Daily prices, at least 35 days old"}</span></div>
              <div className="company-columns" role="presentation">
                {found.map((company) => (
                  <div
                    key={company.symbol} id={idOf(company)} role="option" className="company" aria-selected={company.symbol === chosen.symbol}
                    data-active={company === active ? "" : undefined}
                    onClick={() => choose(side, company)} onPointerMove={() => setActive(company)}
                  >
                    {company.name}<span>{ticker(company)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {shown.length ? null : (
          <p className="px-3 py-4">No match among these {total} companies. Try part of a name, such as &quot;bank&quot;.</p>
        )}
      </div>
    </dialog>
  );
}
