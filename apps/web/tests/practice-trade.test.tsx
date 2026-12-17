import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import { PracticeTrade } from "@/components/practice-trade";

beforeEach(() => {
  render(<PracticeTrade />);
});
const slider = () => screen.getByRole("slider", { name: /Your stop-loss/ });
const place = (value: number) => fireEvent.change(slider(), { target: { value: String(value) } });
const uncover = () => userEvent.click(screen.getByRole("button", { name: /^Uncover the next/ }));
const words = () => document.querySelector(".trade-words")!;
const figure = (term: string) => within(screen.getByText(term).parentElement!).getByRole("definition").textContent;

it("works out the shares and the planned loss from the stop-loss", () => {
  expect([figure("Number of shares"), figure("Planned loss")]).toEqual(["200", "₹2,000"]);
  place(401);
  expect([figure("Number of shares"), figure("Planned loss")]).toEqual(["181", "₹1,991"]);
  expect(slider()).toHaveAttribute("aria-valuetext", "₹401, ₹11 below the buying price");
  expect(words()).toHaveTextContent("The plan: buy at ₹412.If the price falls to ₹401, you sell and lose ₹11 a share. 181 shares keep that loss within ₹2,000, the limit in this example.");
});

it("tells what happened, then covers the days again", async () => {
  await uncover();
  expect(words()).toHaveTextContent("Sold at ₹402 on day 15. ₹2,000 lost, as planned.With no stop-loss, the same 200 shares held to day 24 would have lost ₹4,800.");
  expect(slider()).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Cover the days and try again" }));
  expect(slider()).toBeEnabled();
  expect(words()).toHaveTextContent("The plan");
});

it("does not claim the stop-loss helped when holding would have lost the same", async () => {
  place(388);
  await uncover();
  expect(words()).toHaveTextContent("Sold at ₹388 on day 22. ₹1,992 lost, as planned.On day 24 the price was the same, so selling early made no difference here.");
  expect(words()).not.toHaveTextContent("would have lost");
});

it("names the US exit in the plan and never shows money made", async () => {
  await userEvent.click(screen.getByRole("radio", { name: "US" }));
  expect(words()).toHaveTextContent("If it rises to $178, you also sell.");
  await uncover();
  expect(words()).toHaveTextContent("Sold at $178 on day 20, the planned exit.This plan worked. The next one may not, and one trade proves nothing.");
  expect(document.body).not.toHaveTextContent(/profit|\bgain|\$100\b/i);
});

it("explains a stop-loss that was too close", async () => {
  await userEvent.click(screen.getByRole("radio", { name: "US" }));
  place(166);
  await uncover();
  expect(words()).toHaveTextContent("Sold at $166 on day 13. $50 lost, as planned.A stop-loss $2 below the buying price was too close here.");
});

it("says it is invented and that the limit is not advice, for either market", async () => {
  expect(screen.getByText("Illustrative example, not a recommendation")).toBeVisible();
  expect(screen.getByText(/^Invented prices/)).toHaveTextContent("The ₹2,000 limit is 1% of an example account of ₹2,00,000, not a rule for you.");
  await userEvent.click(screen.getByRole("radio", { name: "US" }));
  expect(screen.getByText(/^Invented prices/)).toHaveTextContent("The $50 limit is 1% of an example account of $5,000");
  expect(screen.getByText("Illustrative example, not a recommendation")).toBeVisible();
});
