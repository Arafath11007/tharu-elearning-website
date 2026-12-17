import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import { CourseFinder, type FoundCourse } from "@/components/course-finder";

const course = (slug: string, over: Partial<FoundCourse>): FoundCourse => ({
  slug, title: slug, summary: "", market: "india", level: "beginner", delivery: "recorded", duration_weeks: 4, total_minutes: 540,
  prerequisites: "", price_amount: 1, price_currency: "INR", weeks: [135, 135, 135, 135], ...over,
});
const COURSES = [course("Basics", {}), course("Abroad", { market: "us", level: "intermediate" })];
const rows = () => screen.queryAllByRole("heading", { level: 2 }).map((row) => row.textContent);

beforeEach(() => history.replaceState(null, "", "/courses"));

it("filters, updates the URL and announces the count", async () => {
  render(<CourseFinder courses={COURSES} heading={<h1>Courses</h1>} lead="" />);
  await userEvent.click(screen.getByRole("radio", { name: "India" }));
  expect(location.search).toBe("?market=india");
  expect(screen.getByRole("status")).toHaveTextContent("1 course");
  expect(rows()).toContain("Basics");
});

it("opens filtered from a shared link", async () => {
  history.replaceState(null, "", "/courses?market=us&level=expert");
  render(<CourseFinder courses={COURSES} heading={null} lead="" />);
  expect(await screen.findByRole("radio", { name: "US" })).toBeChecked();
  expect(screen.getAllByText("1 course").length).toBeGreaterThan(0);
});

it("explains an empty result and keeps the pace when filters are cleared", async () => {
  history.replaceState(null, "", "/courses?market=us&level=beginner&hours=2");
  render(<CourseFinder courses={COURSES} heading={null} lead="" />);
  expect(await screen.findByRole("heading", { name: "No course fits both choices." })).toBeVisible();
  await userEvent.click(screen.getAllByRole("button", { name: "Clear filters" })[0]);
  expect(location.search).toBe("?hours=2");
  expect(rows()).toHaveLength(2);
});

it("gives pace, format, prerequisites and price for each course", () => {
  render(<CourseFinder courses={[course("Basics", { prerequisites: "A notebook", price_amount: 4999 })]} heading={null} lead="" />);
  const row = screen.getByRole("listitem");
  expect(row).toHaveTextContent("4 weeks, about 2 h 15 min a week");
  expect(row).toHaveTextContent("₹4,999 for the full course");
  expect(screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent])).toEqual([
    ["Level", "Beginner"], ["How you study", "Recorded, at your own pace"], ["Before you start", "A notebook"],
  ]);
});

it("announces the new length for every course shown", async () => {
  render(<CourseFinder courses={COURSES} heading={null} lead="" />);
  await userEvent.click(screen.getByRole("radio", { name: "2 hours" }));
  expect(screen.getByRole("status")).toHaveTextContent("At 2 hours a week: Basics 5 weeks, Abroad 5 weeks");
});

it("says when the drawing does not show every week, and never moves live dates", async () => {
  render(<CourseFinder courses={[course("Long", { weeks: [720] }), course("Live", { delivery: "live" })]} heading={null} lead="" />);
  await userEvent.click(screen.getByRole("radio", { name: "1 hour" }));
  const [long, live] = screen.getAllByRole("listitem");
  expect(long).toHaveTextContent("12 weeks at 1 hour a week");
  expect(long).toHaveTextContent("and 1 more week");
  expect(live).toHaveTextContent("4 weeks, about 2 h 15 min a week");
});
