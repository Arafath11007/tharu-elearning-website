import { expect, test } from "@playwright/test";
import { API } from "../stack";

for (const [name, url] of [["site", "/contact"], ["admin", `${API}/admin/login`]]) {
  test(`the ${name} runs no scripts from elsewhere and sends nothing to other sites`, async ({ page }) => {
    await page.goto(url);
    const blocked = await page.evaluate(async () => {
      const seen: string[] = [];
      document.addEventListener("securitypolicyviolation", (event) => seen.push(event.effectiveDirective));
      document.body.append(Object.assign(document.createElement("script"), { src: "https://evil.example/x.js" }));
      document.body.append(Object.assign(new Image(), { src: "https://evil.example/x.png" }));
      await fetch("https://evil.example/").catch(() => {});
      const button = document.createElement("div");
      button.innerHTML = '<button onclick="window.ran = true">x</button>';
      document.body.append(button);
      button.querySelector("button")!.click();
      await new Promise((done) => setTimeout(done, 300));
      return { seen, ran: "ran" in window };
    });
    expect(blocked.seen).toEqual(expect.arrayContaining(["script-src-elem", "img-src", "connect-src"]));
    expect(blocked.ran).toBe(false);
  });
}
