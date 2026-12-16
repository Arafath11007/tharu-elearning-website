import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import { CourseComparison } from "@/components/course-comparison";
import type { CourseSummary } from "@/lib/api/client";

const course = (slug: string, over: Partial<CourseSummary>): CourseSummary => ({
  slug, title: slug, summary: "", market: "india", level: "beginner", delivery: "recorded", duration_weeks: 4,
  lesson_count: 18, total_minutes: 540, format: "", prerequisites: "", price_amount: 1, price_currency: "INR", ...over,
});
const COURSES = [course("Basics", {}), course("Abroad", { market: "us", level: "intermediate" })];
const rows = () => screen.queryAllByRole("heading", { level: 3 }).map((row) => row.textContent);

beforeEach(() => history.replaceState(null, "", "/courses"));

it("filters, updates the URL and announces the count", async () => {
  render(<CourseComparison courses={COURSES} heading={<h1>Courses</h1>} />);
  await userEvent.click(screen.getByRole("radio", { name: "India" }));
  expect(location.search).toBe("?market=india");
  expect(document.querySelector("[aria-live]")).toHaveTextContent("1 course");
  expect(rows()).toContain("Basics");
});

it("opens filtered from a shared link", async () => {
  history.replaceState(null, "", "/courses?market=us&level=expert");
  render(<CourseComparison courses={COURSES} heading={null} />);
  expect(await screen.findByRole("radio", { name: "US" })).toBeChecked();
  expect(screen.getAllByText("1 course").length).toBeGreaterThan(0);
});

it("explains an empty result and keeps the pace when filters are cleared", async () => {
  history.replaceState(null, "", "/courses?market=us&level=beginner&pace=2");
  render(<CourseComparison courses={COURSES} heading={null} />);
  expect(await screen.findByRole("heading", { name: "No course matches both choices." })).toBeVisible();
  await userEvent.click(screen.getAllByRole("button", { name: "Clear filters" })[0]);
  expect(location.search).toBe("?pace=2");
  expect(rows()).toHaveLength(2);
});

it("gives duration, format, prerequisites and price for each course", () => {
  render(<CourseComparison courses={[course("Basics", { prerequisites: "A notebook", price_amount: 4999 })]} heading={null} />);
  const row = screen.getByRole("listitem");
  expect(row).toHaveTextContent("4 weeks");
  expect(row).toHaveTextContent("Price ₹4,999");
  expect(screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent])).toEqual([
    ["How you study", "Recorded, at your own pace"], ["Level, market", "Beginner, India"], ["Before you start", "A notebook"],
  ]);
});

it("announces the new length for every course shown", async () => {
  render(<CourseComparison courses={COURSES} heading={null} />);
  await userEvent.click(screen.getByRole("radio", { name: "2 hours" }));
  expect(document.querySelector("[aria-live]")).toHaveTextContent("At 2 hours a week: Basics 5 weeks, Abroad 5 weeks");
});
