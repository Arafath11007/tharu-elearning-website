import Link from "next/link";
import type { ReactNode } from "react";
import type { Credential, Milestone, Profile } from "@/lib/api/client";
import { longDate, plural } from "@/lib/format";
import { dateIn, IST } from "@/lib/schedule";

type Kind = Milestone["kind"] | Credential["kind"];

/** An empty slot's text comes from its kind. Whatever was typed in the admin is ignored. */
const EMPTY_SLOT: Record<Kind, string> = {
  career: "Career history to be added",
  teaching: "Teaching history to be added",
  registration: "Registration to be added",
  certificate: "Certificate to be added",
  education: "Education to be added",
  membership: "Membership to be added",
  record: "Documents to be added",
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
    <section id="record" className="section page scroll-mt-6" aria-labelledby="record-title">
      <h2 id="record-title" className={years_trading ? "type-display max-w-[1036px]" : "type-section"}>
        {years_trading ? `I have traded Indian and US stocks for ${plural(years_trading, "year")}.` : "Experience and certificates"}
      </h2>
      {markets.length ? (
        <div className="cols mt-8 gap-y-8 md:mt-12">
          {markets.map((market) => (
            <div key={market.market} className="md:col-span-4 lg:col-span-6">
              <h3 className="type-item">{market.title}</h3>
              <p className="read mt-2">{market.body}</p>
            </div>
          ))}
        </div>
      ) : null}

      {real.some((entry) => entry.links.length) ? (
        <p className="read mt-12">Where there is a paper behind an entry, you can open it here.</p>
      ) : null}
      {GROUPS.map((group) => {
        const rows = real.filter((entry) => group.kinds.includes(entry.kind));
        return rows.length ? (
          <section key={group.title}>
            <h3 className="type-item mt-12 mb-2">{group.title}</h3>
            <ul>{rows.map((entry) => <RecordRow key={entry.id} entry={entry} />)}</ul>
          </section>
        ) : null;
      })}

      {emptyKinds.length ? (
        <div className="empty-slots">
          <div>
            <h3 className="type-item">Not published yet</h3>
            <p className="mt-2">Rajesh&apos;s history and papers will go here. Nothing in this box is a qualification.</p>
          </div>
          <ul>{emptyKinds.map((kind) => <li key={kind}>{EMPTY_SLOT[kind]}</li>)}</ul>
        </div>
      ) : null}
      <p className="type-small read mt-4 text-ink-muted">
        Trading results are not shown. Past results say little about what you would make or lose.
      </p>
    </section>
  );
}

function RecordRow({ entry }: { entry: Entry }) {
  const proof = entry.links.length > 0;
  const details = entry.details.filter(Boolean);
  return (
    <li className="record-row" data-proof={proof ? "" : undefined} data-plain={proof || entry.onRequest ? undefined : ""}>
      <div className="record-claim">
        <h4 className="type-item">{entry.title}</h4>
        <p className="mt-1">
          {details.map((detail, index) => <span key={index}>{index ? ", " : ""}{detail}</span>)}
        </p>
        {entry.body ? <p className="read mt-1">{entry.body}</p> : null}
      </div>
      {proof ? (
        <>
          <span className="record-line" aria-hidden="true" />
          <div className="record-proof">
            <p className="font-bold">You can check this</p>
            {entry.source ? <p>{entry.source}</p> : null}
            <ul>
              {entry.links.map((link) => (
                <li key={link.text}>
                  <a href={link.href} rel="noopener" className="inline-flex min-h-11 items-center">
                    <span>{link.text}<span className="sr-only">: {entry.title}</span></span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : entry.onRequest ? (
        <div className="record-proof">
          {entry.source ? <p>{entry.source}</p> : null}
          <Link href="/contact" className="inline-flex min-h-11 items-center">
            <span>Ask Rajesh for a copy<span className="sr-only">: {entry.title}</span></span>
          </Link>
        </div>
      ) : null}
    </li>
  );
}
