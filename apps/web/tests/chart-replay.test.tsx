import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ChartReplay } from "@/components/chart-replay";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  render(<ChartReplay />);
});
const slider = () => screen.getByRole("slider", { name: "Day in the example" });

it("starts finished, with the event named only on its day", () => {
  expect(slider()).toHaveAttribute("aria-valuetext", "Day 24 of 24, closed at ₹388.00.");
  fireEvent.change(slider(), { target: { value: "10" } });
  expect(slider()).toHaveAttribute("aria-valuetext", "Day 10 of 24, closed at ₹414.50. Entry.");
});

it("moves between notes with Page Up and Page Down", () => {
  for (const [key, day] of [["PageDown", "15"], ["PageDown", "10"], ["PageDown", "9"], ["PageDown", "9"], ["PageUp", "10"]]) {
    fireEvent.keyDown(slider(), { key });
    expect(slider()).toHaveValue(day);
  }
});

it("jumps to a note, marks it and reads it out", async () => {
  await userEvent.click(screen.getByRole("button", { name: /Stop-loss/ }));
  expect(slider()).toHaveValue("9");
  expect(screen.getByRole("button", { name: /Stop-loss/ })).toHaveAttribute("aria-current", "step");
  expect(document.querySelector("[aria-live]")).toHaveTextContent("Stop-loss, day 9. This comes first.");
});

it("switches to the US example at day 24 and never shows money made", async () => {
  await userEvent.click(screen.getByRole("button", { name: /Entry/ }));
  await userEvent.click(screen.getByRole("radio", { name: "US example" }));
  expect(await screen.findByRole("heading", { name: /Quilmere Tools/ })).toBeVisible();
  expect(slider()).toHaveValue("24");
  expect(document.body).not.toHaveTextContent(/profit|\$100\b/i);
});
