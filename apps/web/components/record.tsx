import Link from "next/link";
import type { ReactNode } from "react";
import type { Credential, Milestone, Profile } from "@/lib/api/client";
import { longDate, plural } from "@/lib/format";
import { dateIn, IST } from "@/lib/schedule";

type Kind = Milestone["kind"] | Credential["kind"];

/** An empty slot's text comes from its kind. Whatever was typed in the admin is ignored. */
const EMPTY_SLOT: Record<Kind, string> = {
  career: "Career history",
  teaching: "Teaching history",
  registration: "Registration",
  certificate: "Certificate",
  education: "Education",
  membership: "Membership",
  record: "Documents",
};
const KIND: Record<Kind, string> = {
  career: "Career", teaching: "Teaching", registration: "Registration", certificate: "Certificate",
  education: "Education", membership: "Membership", record: "Record",
};
const GROUPS: { title: string; kinds: Kind[] }[] = [
  { title: "Experience", kinds: ["career", "teaching"] },
  { title: "Registrations", kinds: ["registration"] },
  { title: "Certificates and education", kinds: ["certificate", "education", "membership"] },
  { title: "Track record", kinds: ["record"] },
];

type Entry = {
  id: string;
  kind: Kind;
  empty: boolean;
  title: string;
  details: ReactNode[];
  body: string | null;
  source: string | null;
  links: { href: string; text: string }[];
  /** A paper exists but is not online, so the visitor can ask for it. */
  onRequest: boolean;
};

const openText = (href: string) =>
  `Open the document${new URL(href, "http://site").pathname.toLowerCase().endsWith(".pdf") ? " (PDF)" : ""}`;

function years({ start_year, end_year }: Milestone): string | null {
  if (start_year && end_year) return start_year === end_year ? `${start_year}` : `${start_year} to ${end_year}`;
  if (start_year) return `since ${start_year}`;
  return end_year ? `until ${end_year}` : null;
}

function fromMilestone(item: Milestone): Entry {
  return {
    id: item.slug, kind: item.kind, empty: item.is_placeholder, title: item.title,
    details: [KIND[item.kind], years(item)], body: item.body, source: null, onRequest: false,
    links: item.evidence_url ? [{ href: item.evidence_url, text: openText(item.evidence_url) }] : [],
  };
}

function fromCredential(item: Credential, today: string): Entry {
  const expired = item.expires_on !== null && item.expires_on < today;
  return {
    id: item.slug, kind: item.kind, empty: item.is_placeholder, title: item.title, body: null,
    onRequest: !item.document_url && !item.verify_url,
    details: [
      KIND[item.kind],
      item.issued_on ? `issued ${longDate(item.issued_on, true)}` : null,
      item.expires_on
        ? expired
          ? <strong key="expired" className="inline-block font-bold text-ink">Expired on {longDate(item.expires_on, true)}</strong>
          : `valid until ${longDate(item.expires_on, true)}`
        : null,
    ],
    source: [item.issuer, item.identifier && `no. ${item.identifier}`].filter(Boolean).join(", ") || null,
    links: [
      ...(item.document_url ? [{ href: item.document_url, text: openText(item.document_url) }] : []),
      ...(item.verify_url ? [{ href: item.verify_url, text: "Check with the issuer" }] : []),
    ],
  };
}

export function TeacherRecord({ profile, now }: { profile: Profile; now: number }) {
  const today = dateIn(now, IST);
  const entries = [
    ...profile.milestones.map(fromMilestone),
    ...profile.credentials.map((item) => fromCredential(item, today)),
  ];
  const real = entries.filter((entry) => !entry.empty);
  const emptyKinds = (Object.keys(EMPTY_SLOT) as Kind[]).filter((kind) => entries.some((entry) => entry.empty && entry.kind === kind));
  const { years_trading, markets } = profile;

  return (
    <section id="record" className="record page" aria-labelledby="record-title">
      <h2 id="record-title" className="type-display">
        {years_trading ? `I have traded Indian and US stocks for ${plural(years_trading, "year")}.` : "Experience and certificates"}
      </h2>
      <div className="space-y-6 lg:space-y-10">
        {markets.map((market) => (
          <div key={market.market}>
            <h3 className="type-item">{market.title}</h3>
            <p className="mt-2 max-w-[30em] text-mute">{market.body}</p>
          </div>
        ))}
        <p className="type-small max-w-[30em] text-mute">
          Trading results are not shown. Past results say little about what you would make or lose.
        </p>
      </div>
      <div className="space-y-10">
        {real.some((entry) => entry.links.length) ? <p>Where there is a paper behind an entry, you can open it here.</p> : null}
        {GROUPS.map((group) => {
          const rows = real.filter((entry) => group.kinds.includes(entry.kind));
          return rows.length ? (
            <section key={group.title}>
              <h3 className="type-item mb-3">{group.title}</h3>
              <ul>{rows.map((entry) => <RecordRow key={entry.id} entry={entry} />)}</ul>
            </section>
          ) : null;
        })}
        {emptyKinds.length ? (
          <div className="not-published">
            <h3 className="type-item">Not published yet</h3>
            <p className="mt-2">Rajesh&apos;s history and papers will go here. Nothing in this box is a qualification.</p>
            <ul>{emptyKinds.map((kind) => <li key={kind}>{EMPTY_SLOT[kind]} <span>to be added</span></li>)}</ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function RecordRow({ entry }: { entry: Entry }) {
  const of = <span className="sr-only">: {entry.title}</span>;
  return (
    <li className="border-t border-line py-4">
      <h4 className="font-semibold">{entry.title}</h4>
      <p>{entry.details.filter(Boolean).map((detail, index) => <span key={index}>{index ? ", " : ""}{detail}</span>)}</p>
      {entry.source ? <p>{entry.source}</p> : null}
      {entry.body ? <p className="mt-1 text-mute">{entry.body}</p> : null}
      {entry.links.length ? (
        <>
          <p className="mt-2 font-semibold">You can check this</p>
          <ul className="flex flex-wrap gap-x-6">
            {entry.links.map((link) => <li key={link.text}><a href={link.href} rel="noopener" className="standalone"><span>{link.text}{of}</span></a></li>)}
          </ul>
        </>
      ) : entry.onRequest ? (
        <Link href="/contact" className="standalone"><span>Ask Rajesh for a copy{of}</span></Link>
      ) : null}
    </li>
  );
}
