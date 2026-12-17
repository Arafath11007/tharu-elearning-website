import type { components } from "./api/schema";

export type EnquiryIn = components["schemas"]["EnquiryIn"];
type ErrorResponse = components["schemas"]["ErrorResponse"];

export const MESSAGE_LIMIT = 2000;

/** In the order they appear, with what to say when a field is wrong. */
export const FIELD_ERRORS = {
  name: "Enter your name, using 2 to 100 characters.",
  email: "Enter an email address like name@example.com.",
  phone: "Enter 7 to 15 digits, or leave this blank.",
  course_slug: "Choose a course from the list.",
  message: "Shorten this to 2,000 characters.",
  consent: "Tick the box so EduFex can keep your details and reply.",
} as const;
export type Field = keyof typeof FIELD_ERRORS;
export const FIELDS = Object.keys(FIELD_ERRORS) as Field[];
export type Values = Record<Exclude<Field, "consent">, string> & { consent: boolean; website: string };

const length = (text: string) => [...text.trim()].length;

const VALID: Record<Field, (values: Values) => boolean> = {
  name: ({ name }) => length(name) >= 2 && length(name) <= 100,
  email: ({ email }) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 254,
  phone: ({ phone }) => !phone.trim() || /^\+?\d{7,15}$/.test(phone.replace(/[\s-]/g, "")),
  course_slug: () => true,
  message: ({ message }) => length(message) <= MESSAGE_LIMIT,
  consent: ({ consent }) => consent,
};

export const wrongFields = (values: Values): Field[] => FIELDS.filter((field) => !VALID[field](values));

export type Outcome =
  | { state: "sent" }
  | { state: "invalid"; fields: Field[] }
  | { state: "limited"; minutes: number | null }
  | { state: "failed" };

export async function sendEnquiry(values: Values): Promise<Outcome> {
  const body: EnquiryIn = {
    name: values.name,
    email: values.email,
    phone: values.phone || null,
    course_slug: values.course_slug || null,
    message: values.message || null,
    consent: true,
    website: values.website,
  };
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 201) return { state: "sent" };
    if (response.status === 429) {
      const seconds = Number(response.headers.get("Retry-After"));
      return { state: "limited", minutes: seconds > 0 ? Math.ceil(seconds / 60) : null };
    }
    if (response.status === 422) {
      const { error } = (await response.json()) as ErrorResponse;
      const named = new Set(error.fields.map(({ field }) => field));
      const fields = FIELDS.filter((field) => named.has(field));
      if (fields.length) return { state: "invalid", fields };
    }
  } catch {
    // Offline, timed out or not JSON. All three read the same to the visitor.
  }
  return { state: "failed" };
}
