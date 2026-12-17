"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { FIELDS, FIELD_ERRORS, type Field, MESSAGE_LIMIT, type Outcome, type Values, sendEnquiry, wrongFields } from "@/lib/enquiry";
import { plural } from "@/lib/format";

type Props = {
  courses: { slug: string; title: string }[];
  selected?: string;
  contactEmail: string | null;
};

const idOf = (field: Field) => `enquiry-${field.replace("_slug", "")}`;

function read(form: HTMLFormElement): Values {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "");
  return {
    name: text("name"), email: text("email"), phone: text("phone"), course_slug: text("course_slug"),
    message: text("message"), consent: data.has("consent"), website: text("website"),
  };
}

export function EnquiryForm({ courses, selected = "", contactEmail }: Props) {
  const [wrong, setWrong] = useState<Field[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sending, setSending] = useState(false);
  const [typed, setTyped] = useState(0);
  const notice = useRef<HTMLDivElement>(null);
  const sent = useRef<HTMLHeadingElement>(null);

  // Each answer to pressing "Send" takes focus, including a repeat of the same one.
  useEffect(() => {
    if (outcome?.state === "sent") sent.current?.focus();
    else if (outcome) notice.current?.focus();
  }, [outcome]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const values = read(event.currentTarget);
    const fields = wrongFields(values);
    setWrong(fields);
    if (fields.length) return setOutcome({ state: "invalid", fields });
    setSending(true);
    const result = await sendEnquiry(values);
    setSending(false);
    if (result.state === "invalid") setWrong(result.fields);
    setOutcome(result);
  }

  /** A wrong field is checked again as it changes. Others wait until the next press. */
  function recheck(event: FormEvent<HTMLFormElement>) {
    const field = (event.target as HTMLInputElement).name as Field;
    if (field === "message") setTyped((event.target as unknown as HTMLTextAreaElement).value.length);
    if (!wrong.includes(field)) return;
    if (!wrongFields(read(event.currentTarget)).includes(field)) setWrong(wrong.filter((other) => other !== field));
  }

  if (outcome?.state === "sent") {
    return (
      <div className="sent">
        <h2 ref={sent} tabIndex={-1} className="type-section">Message sent</h2>
        <svg className="sent-stroke" width="72" height="8" viewBox="0 0 72 8" aria-hidden="true" focusable="false">
          <path d="M0 4H72" pathLength={1} />
        </svg>
        <p className="read mt-6">
          Rajesh will reply to the email address you gave. If you do not see his reply, check your spam folder.
        </p>
        <Link href="/courses" className="standalone mt-2">Back to courses</Link>
      </div>
    );
  }

  const field = (name: Field, help?: string) => ({
    id: idOf(name), name,
    readOnly: sending,
    "aria-invalid": wrong.includes(name) || undefined,
    "aria-describedby":
      [help && `${idOf(name)}-help`, wrong.includes(name) && `${idOf(name)}-error`].filter(Boolean).join(" ") || undefined,
  });

  return (
    // POST, so a press before the page is ready can never put personal details in the address.
    <form method="post" noValidate onSubmit={submit} onInput={recheck} className="form">
      {outcome && (outcome.state !== "invalid" || wrong.length > 0) ? (
        <div ref={notice} tabIndex={-1} role="group" aria-labelledby="enquiry-notice" className="form-notice">
          <Warning />
          <div>
            {outcome.state === "invalid" ? (
              <>
                <p id="enquiry-notice" className="font-bold">Fix {plural(wrong.length, "thing")} to send your message</p>
                <ul className="mt-1 space-y-1">
                  {FIELDS.filter((name) => wrong.includes(name)).map((name) => (
                    <li key={name}>
                      <a
                        href={`#${idOf(name)}`} className="inline-flex min-h-11 items-center text-ink hover:text-ink"
                        onClick={(event) => {
                          event.preventDefault();
                          document.getElementById(idOf(name))?.focus();
                        }}
                      >
                        {FIELD_ERRORS[name]}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p id="enquiry-notice" className="font-bold">
                {outcome.state === "limited"
                  ? `Too many messages came from your network. Wait ${outcome.minutes ? plural(outcome.minutes, "minute") : "a few minutes"}, then send again. Your answers are still here.`
                  : "Your message was not sent. Check your connection and try again. Your answers are still here."}
                {outcome.state === "failed" && contactEmail ? (
                  <> Or write to <a href={`mailto:${contactEmail}`} className="text-ink hover:text-ink">{contactEmail}</a>.</>
                ) : null}
              </p>
            )}
          </div>
        </div>
      ) : null}

      <Row name="name" label="Your name" wrong={wrong}>
        <input {...field("name")} type="text" autoComplete="name" className="input" />
      </Row>
      <Row name="email" label="Email" help="Rajesh replies here." wrong={wrong}>
        <input {...field("email", "help")} type="email" inputMode="email" autoComplete="email" spellCheck={false} className="input" />
      </Row>
      <Row name="phone" label="Phone (optional)" help="You can leave this blank. Include the country code if you are outside India." wrong={wrong}>
        <input {...field("phone", "help")} type="tel" autoComplete="tel" className="input" />
      </Row>
      <Row name="course_slug" label="Course" wrong={wrong}>
        {/* A select cannot be read-only. */}
        <div className="select" inert={sending}>
          <select {...{ ...field("course_slug"), readOnly: undefined }} defaultValue={selected} className="input">
            <option value="">I&apos;m not sure yet</option>
            {courses.map((course) => <option key={course.slug} value={course.slug}>{course.title}</option>)}
          </select>
          <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
            <path d="m1 1 5 5 5-5" />
          </svg>
        </div>
      </Row>
      <Row name="message" label="Your question (optional)" help="Say what you already know and what confuses you. Please do not send your PAN, bank or account details. Rajesh cannot tell you what to buy or sell." wrong={wrong}>
        <textarea {...field("message", "help")} rows={6} className="input" />
        {typed > 1800 ? (
          <p className="type-small mt-1 text-mute" aria-live="polite">
            {typed.toLocaleString("en-IN")} of {MESSAGE_LIMIT.toLocaleString("en-IN")} characters
          </p>
        ) : null}
      </Row>
      <div className="form-row" data-wrong={wrong.includes("consent") ? "" : undefined}>
        <label className="consent" inert={sending}>
          <input {...{ ...field("consent"), readOnly: undefined }} type="checkbox" value="yes" />
          <span>I agree that EduFex may store these details and use them to answer my message.</span>
        </label>
        <FieldError name="consent" wrong={wrong} />
        <p className="pl-9"><Link href="/privacy" className="inline-flex min-h-11 items-center">Read the privacy policy</Link></p>
      </div>
      <div className="form-trap" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input id="enquiry-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="button" aria-disabled={sending || undefined}>
        {sending ? "Sending message" : "Send message"}
      </button>
      <noscript><p className="mt-4 font-bold">Sending this form needs JavaScript. Turn it on in your browser, then load the page again.</p></noscript>
    </form>
  );
}

type RowProps = { name: Field; label: string; help?: string; wrong: Field[]; children: ReactNode };

function Row({ name, label, help, wrong, children }: RowProps) {
  return (
    <div className="form-row" data-wrong={wrong.includes(name) ? "" : undefined}>
      <label htmlFor={idOf(name)} className="type-ui">{label}</label>
      {help ? <p id={`${idOf(name)}-help`} className="type-small text-mute">{help}</p> : null}
      <div className="mt-2">{children}</div>
      <FieldError name={name} wrong={wrong} />
    </div>
  );
}

function FieldError({ name, wrong }: { name: Field; wrong: Field[] }) {
  if (!wrong.includes(name)) return null;
  return (
    <p id={`${idOf(name)}-error`} className="mt-2 flex gap-2 font-bold">
      <Warning />
      {FIELD_ERRORS[name]}
    </p>
  );
}

function Warning() {
  return (
    <svg className="mt-1 flex-none" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
      <path d="M10 2.5 18.5 17.5H1.5Z" />
      <path d="M10 8v4.5M10 14v1.75" />
    </svg>
  );
}
