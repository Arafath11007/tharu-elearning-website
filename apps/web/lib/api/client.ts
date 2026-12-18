import "server-only";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type Profile = Schemas["ProfileOut"];
export type ScheduleBlock = Schemas["ScheduleBlockOut"];
export type Milestone = Schemas["MilestoneOut"];
export type Credential = Schemas["CredentialOut"];
export type Testimonial = Schemas["TestimonialOut"];
export type CourseSummary = Schemas["CourseSummary"];
export type CourseDetail = Schemas["CourseDetail"];
export type CourseModule = Schemas["ModuleOut"];
export type Lesson = Schemas["LessonOut"];
export type Faq = Schemas["FaqOut"];
export type MarketBars = Schemas["MarketBars"];

export const CONTENT_TAG = "content";

/** Throws on any failure, so a build stops and a revalidation keeps the last good page. */
async function get(path: string): Promise<Response> {
  const base = process.env.API_URL;
  if (!base) throw new Error("API_URL is not set");
  return fetch(`${base}/api/v1${path}`, {
    next: { revalidate: 60, tags: [CONTENT_TAG] },
    signal: AbortSignal.timeout(10_000),
  });
}

async function json<T>(path: string): Promise<T> {
  const response = await get(path);
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return response.json();
}

export const getProfile = () => json<Profile>("/profile");

export const getCourses = async () =>
  (await json<Schemas["CourseList"]>("/courses")).items;

export const getFaqs = async () => (await json<Schemas["FaqList"]>("/faqs")).items;

/** `null` when no published course has this slug. */
export async function getCourse(slug: string): Promise<CourseDetail | null> {
  const path = `/courses/${encodeURIComponent(slug)}`;
  const response = await get(path);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return response.json();
}

export async function getCourseDetails(): Promise<CourseDetail[]> {
  const courses = await getCourses();
  const details = await Promise.all(courses.map((course) => getCourse(course.slug)));
  return details.filter((course) => course !== null);
}

/** The picker's companies. Home still renders without them, with the practice chart, so a failure gives an empty list. */
export async function getMarketCompanies(kind?: "real"): Promise<Schemas["CompanyOut"][]> {
  try {
    return (await json<Schemas["CompanyList"]>(`/market/companies${kind ? `?kind=${kind}` : ""}`)).items;
  } catch {
    return [];
  }
}

/** The prices the chart opens on, for their kind and caption, so the caption's space is right before the browser asks. */
export async function getOpeningBars(market: "india" | "us", symbol: string): Promise<MarketBars | null> {
  try {
    return await json<MarketBars>(`/market/bars?${new URLSearchParams({ market, symbol })}`);
  } catch {
    return null;
  }
}
