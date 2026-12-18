import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EnquiryForm } from "@/components/enquiry-form";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const reply = (status: number, body: unknown, headers?: HeadersInit) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status, headers }));
const show = (contactEmail: string | null = null) =>
  render(<EnquiryForm courses={[{ slug: "a", title: "Course A" }]} selected="a" contactEmail={contactEmail} />);
const send = () => userEvent.click(screen.getByRole("button", { name: "Send message" }));

async function fill() {
  await userEvent.type(screen.getByLabelText("Your name"), "Asha");
  await userEvent.type(screen.getByLabelText("Email"), "asha@example.com");
  await userEvent.click(screen.getByRole("checkbox"));
}

it("lists what to fix, moves focus there and clears a field as soon as it is right", async () => {
  show();
  await send();
  const notice = screen.getByRole("group", { name: "Fix 3 things to send your message" });
  expect(notice).toHaveFocus();
  expect(fetchMock).not.toHaveBeenCalled();
  const name = screen.getByLabelText("Your name");
  expect(name).toHaveAccessibleDescription("Enter your name, using 2 to 100 characters.");
  await userEvent.click(screen.getByRole("link", { name: "Enter your name, using 2 to 100 characters." }));
  expect(name).toHaveFocus();
  await userEvent.type(name, "Asha");
  expect(name).not.toHaveAttribute("aria-invalid");
  expect(screen.getByText("Fix 2 things to send your message")).toBeVisible();
});

it("sends the preselected course and confirms with focus", async () => {
  show();
  await fill();
  reply(201, { status: "received" });
  await send();
  const heading = await screen.findByRole("heading", { name: "Message sent" });
  await waitFor(() => expect(heading).toHaveFocus());
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
    name: "Asha", email: "asha@example.com", phone: null, course_slug: "a", message: null, consent: true, website: "",
  });
});

it("puts errors from the API on their fields", async () => {
  show();
  await fill();
  reply(422, { error: { code: "validation_error", message: "", fields: [{ field: "email", message: "No" }] } });
  await send();
  expect(await screen.findByText("Fix 1 thing to send your message")).toBeVisible();
  expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
});

it.each([
  ["61", "Wait 2 minutes"],
  [undefined, "Wait a few minutes"],
])("says how long to wait when Retry-After is %s", async (seconds, text) => {
  show();
  await fill();
  reply(429, {}, seconds ? { "Retry-After": seconds } : undefined);
  await send();
  expect(await screen.findByText(new RegExp(text))).toBeVisible();
  expect(screen.getByLabelText("Your name")).toHaveValue("Asha");
});

it("keeps the answers when the request fails, and offers the email address", async () => {
  show("help@example.com");
  await fill();
  fetchMock.mockRejectedValueOnce(new TypeError("offline"));
  await send();
  expect(await screen.findByText(/Check your connection/)).toHaveTextContent("Or write to help@example.com.");
  expect(screen.getByLabelText("Email")).toHaveValue("asha@example.com");
  expect(screen.getByRole("button", { name: "Send message" })).not.toHaveAttribute("aria-disabled");
});

it("ignores a second press while sending", async () => {
  show();
  await fill();
  fetchMock.mockReturnValueOnce(new Promise(() => {}));
  await send();
  const button = screen.getByRole("button", { name: "Sending message" });
  await userEvent.click(button);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("Your name")).toHaveAttribute("readonly");
});
