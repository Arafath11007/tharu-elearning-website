import type { ReactNode } from "react";
import type { Credential, Milestone, Profile } from "@/lib/api/client";
import { longDate } from "@/lib/format";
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
const GROUPS: { title: string; kinds: Kind[]; intro?: string }[] = [
  { title: "Experience", kinds: ["career", "teaching"] },
  { title: "Registrations", kinds: ["registration"] },
  { title: "Certificates and education", kinds: ["certificate", "education", "membership"] },
  {
    title: "Track record",
    kinds: ["record"],
    intro:
      "His history and papers you can read. Trading results are not shown here, because past results say little about what you would make or lose.",
  },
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
    details: [KIND[item.kind], years(item)], body: item.body, source: null,
    links: item.evidence_url ? [{ href: item.evidence_url, text: openText(item.evidence_url) }] : [],
  };
}

function fromCredential(item: Credential, today: string): Entry {
  const expired = item.expires_on !== null && item.expires_on < today;
  return {
    id: item.slug, kind: item.kind, empty: item.is_placeholder, title: item.title, body: null,
    details: [
      KIND[item.kind],
      item.issued_on ? `issued ${longDate(item.issued_on, true)}` : null,
      item.expires_on
        ? expired
          ? <strong key="expired" className="font-bold text-ink">Expired on {longDate(item.expires_on, true)}</strong>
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
  const careerProof = entries.some((entry) => entry.kind === "career" && !entry.empty && entry.links.length > 0);
  const statement: Entry = {
    id: "years-trading", kind: "career", empty: false, title: "Trading Indian and US stocks",
    details: [], body: `He says he has traded for ${profile.years_trading} years.`, source: null, links: [],
  };
  const real = [statement, ...entries.filter((entry) => !entry.empty)];
  const checkable = real.filter((entry) => entry.links.length > 0).length;

  return (
    <section id="record" className="section page scroll-mt-6" aria-labelledby="record-title">
      <h2 id="record-title" className="type-section">Check the teacher first</h2>
      <p className="mt-4 max-w-[60ch]">
        {checkable
          ? `You can open or check the proof for ${checkable} of ${real.length} entries below.`
          : "Nothing here can be checked yet. Rajesh's documents are still to be added."}
      </p>
      {GROUPS.map((group) => {
        const rows = entries.filter((entry) => group.kinds.includes(entry.kind));
        if (group.title === "Experience") rows.unshift(statement);
        if (!rows.length) return null;
        return (
          <section key={group.title}>
            <h3 className="type-item mt-12 mb-2">{group.title}</h3>
            {group.intro ? <p className="read mb-4">{group.intro}</p> : null}
            <ul>
              {rows.map((entry) => (
                <RecordRow
                  key={entry.id}
                  entry={entry}
                  seeCareer={entry === statement && careerProof}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}

function RecordRow({ entry, seeCareer }: { entry: Entry; seeCareer: boolean }) {
  const state = entry.empty ? "empty" : entry.links.length ? "proof" : "statement";
  const details = entry.details.filter(Boolean);
  return (
    <li className="record-row" data-state={state}>
      <div className="record-claim">
        <h4 className={`type-item ${entry.empty ? "text-ink-muted" : ""}`}>
          {entry.empty ? EMPTY_SLOT[entry.kind] : entry.title}
        </h4>
        {entry.empty ? (
          <p className="mt-1 text-ink-muted">This is an empty slot, not a qualification.</p>
        ) : (
          <>
            {details.length ? (
              <p className="mt-1">
                {details.map((detail, index) => <span key={index}>{index ? ", " : ""}{detail}</span>)}
              </p>
            ) : null}
            {entry.body ? <p className="read mt-1">{entry.body}</p> : null}
          </>
        )}
      </div>
      <span className="record-line" aria-hidden="true" />
      <div className="record-proof">
        {state === "empty" ? <p className="text-ink-muted">Nothing to check yet</p> : null}
        {state === "statement" ? (
          <>
            <p className="font-bold">Rajesh&apos;s own statement</p>
            <p>{seeCareer ? "See the career entries below for what is published." : "No document is published for this."}</p>
          </>
        ) : null}
        {state === "proof" ? (
          <>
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
          </>
        ) : null}
      </div>
    </li>
  );
}
