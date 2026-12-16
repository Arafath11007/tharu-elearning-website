import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { TeacherRecord } from "@/components/record";
import { Testimonials } from "@/components/testimonials";
import type { Credential, Milestone, Profile } from "@/lib/api/client";

// Invented entries for these tests only. They must never reach the seed.
const credential = (over: Partial<Credential>): Credential => ({
  slug: "c", kind: "certificate", title: "Test certificate", issuer: null, identifier: null, issued_on: null,
  expires_on: null, document_url: null, verify_url: null, is_placeholder: false, ...over,
});
const milestone = (over: Partial<Milestone>): Milestone => ({
  slug: "m", kind: "career", title: "Test job", body: "Test body", start_year: 2014, end_year: 2019,
  evidence_url: null, is_placeholder: false, ...over,
});
const NOW = Date.parse("2026-12-16T09:00Z");
const show = (over: Partial<Profile>) =>
  render(<TeacherRecord now={NOW} profile={{ years_trading: 12, markets: [], milestones: [], credentials: [], ...over } as Profile} />);
const rowOf = (title: string) => within(screen.getByRole("heading", { name: title }).closest("li")!);

it("shows nothing that was typed into an empty slot", () => {
  const { container } = show({
    credentials: [credential({
      is_placeholder: true, title: "Leaked title", issuer: "Leaked issuer", identifier: "LEAK-1", issued_on: "2020-01-01",
      document_url: "/media/leak.pdf", verify_url: "https://leak.example",
    })],
    milestones: [milestone({ is_placeholder: true, title: "Leaked job", body: "Leaked body" })],
  });
  expect(container.innerHTML).not.toMatch(/leak/i);
  expect(container).not.toHaveTextContent("2014");
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Career history to be added", "Certificate to be added"]);
  expect(screen.getByText(/Nothing in this box is a qualification/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Experience" })).toBeNull();
  expect(screen.queryByRole("link")).toBeNull();
});

it("links an entry that has proof, and offers a copy of one that has not", () => {
  show({
    credentials: [
      credential({ issuer: "Test issuer", identifier: "42", issued_on: "2021-03-04", document_url: "/media/a.PDF", verify_url: "https://issuer.example" }),
      credential({ slug: "d", title: "Unproved", is_placeholder: false }),
      credential({ slug: "e", is_placeholder: true }),
    ],
  });
  const row = rowOf("Test certificate");
  expect(row.getByText("Test issuer, no. 42")).toBeVisible();
  expect(row.getByText(/issued 4 March 2021/)).toBeVisible();
  expect(row.getByRole("link", { name: "Open the document (PDF): Test certificate" })).toHaveAttribute("href", "/media/a.PDF");
  expect(row.getByRole("link", { name: "Check with the issuer: Test certificate" })).toHaveAttribute("rel", "noopener");
  expect(rowOf("Unproved").getByRole("link", { name: "Ask Rajesh for a copy: Unproved" })).toHaveAttribute("href", "/contact");
  expect(rowOf("Unproved").queryByText("You can check this")).toBeNull();
  expect(screen.getByText(/Where there is a paper behind an entry/)).toBeVisible();
});

it("keeps an expired entry and says so", () => {
  show({ credentials: [credential({ expires_on: "2026-12-15" }), credential({ slug: "d", title: "Valid", expires_on: "2026-12-16" })] });
  expect(rowOf("Test certificate").getByText("Expired on 15 December 2026")).toBeVisible();
  expect(rowOf("Valid").getByText(/valid until 16 December 2026/)).toBeVisible();
});

it("shows history without a file as it is, and one slot for each empty kind", () => {
  show({ milestones: [milestone({}), milestone({ slug: "n", is_placeholder: true }), milestone({ slug: "o", is_placeholder: true })] });
  expect(rowOf("Test job").queryByRole("link")).toBeNull();
  expect(screen.getAllByText("Career history to be added")).toHaveLength(1);
});

it("states the years from the profile, and hides the box and groups with nothing in them", () => {
  const { unmount } = show({});
  expect(screen.getByRole("heading", { name: "I have traded Indian and US stocks for 12 years." })).toBeVisible();
  expect(screen.getAllByRole("heading")).toHaveLength(1);
  unmount();
  show({ years_trading: 0 });
  expect(screen.getByRole("heading", { name: "Experience and certificates" })).toBeVisible();
});

it("renders no testimonials section without testimonials", () => {
  expect(render(<Testimonials items={[]} />).container).toBeEmptyDOMElement();
});
