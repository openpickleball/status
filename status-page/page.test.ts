// Opens the built page in Chrome with a stub GitHub API. Nothing here reaches
// the network: every request is answered below or blocked.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright-core";

const exported =
  process.env.EXPORT_DIR ?? join(import.meta.dirname, "site", "__sapper__", "export");
const origin = "https://status.openpb.org";
const types: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
};
const cors = { "access-control-allow-origin": "*" };

interface PageOptions {
  labels?: string[];
  comments?: string[];
  /** Keep the content security policy. Off, a test sees the patch alone. */
  policy?: boolean;
}

let browser: Browser;
before(async () => {
  browser = await chromium.launch({ channel: "chrome" });
});
after(async () => {
  await browser?.close();
});

async function open(path: string, options: PageOptions = {}) {
  const { labels = ["status"], comments = [], policy = false } = options;
  const context = await browser.newContext();
  context.setDefaultTimeout(10_000);
  const page = await context.newPage();
  const requests: string[] = [];
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) violations.push(message.text());
  });

  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url.href);
    if (url.origin === origin) {
      let file = join(exported, url.pathname === "/" ? "index.html" : url.pathname);
      // GitHub Pages answers an unknown path with 404.html.
      const found = existsSync(file) && statSync(file).isFile();
      if (!found) file = join(exported, "404.html");
      let body: string | Buffer = readFileSync(file);
      if (!policy && file.endsWith(".html")) {
        body = body.toString().replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
      }
      await route.fulfill({
        status: found ? 200 : 404,
        contentType: types[extname(file)] ?? "application/octet-stream",
        body,
      });
    } else if (url.hostname === "api.github.com") {
      const issue = {
        number: 7,
        title: "Test issue title",
        state: "open",
        body: "",
        created_at: "2027-01-01T00:00:00Z",
        labels: labels.map((name) => ({ name })),
      };
      let json: unknown = [];
      if (url.pathname.endsWith("/issues/7")) json = issue;
      if (url.pathname.endsWith("/issues/7/comments")) {
        json = comments.map((body) => ({
          body,
          created_at: "2027-01-01T00:00:00Z",
          html_url: "https://github.com/openpickleball/status/issues/7",
          user: { login: "someone", html_url: "https://github.com/someone" },
        }));
      }
      await route.fulfill({ json, headers: cors });
    } else if (url.pathname.endsWith("/summary.json")) {
      const body = readFileSync(join(import.meta.dirname, "..", "history", "summary.json"));
      await route.fulfill({ contentType: "application/json", headers: cors, body });
    } else {
      await route.abort();
    }
  });
  await page.goto(origin + path);
  return { page, requests, violations };
}

/** True when a payload ran, after giving its events time to fire. */
async function ran(page: Page): Promise<boolean> {
  await page.waitForTimeout(500);
  return page.evaluate(() => "ran" in globalThis);
}

const payloads: Record<string, string> = {
  "image handler": `<img src=x onerror="window.ran=1">`,
  "svg handler": `<svg onload="window.ran=1"></svg>`,
  "frame": `<iframe srcdoc="<script>parent.ran=1</script>"></iframe>`,
  "markdown link attribute": `[x](https://example.com"onfocus="window.ran=1"autofocus="1)`,
  "markdown image attribute": `![x](y"onerror="window.ran=1)`,
  "script link": `[x](javascript:window.ran=1)`,
  "form and style": `<form action="https://example.com"><button style="position:fixed">x</button></form><style>*{opacity:0}</style>`,
};

describe("the built page", { concurrency: 4 }, () => {
  for (const [name, comment] of Object.entries(payloads)) {
    test(`a comment cannot add active HTML: ${name}`, async () => {
      const { page } = await open("/incident/7", { comments: [comment] });
      await page.locator("article").waitFor({ state: "attached" });
      const unsafe = await page.locator("article > p").evaluate((root) =>
        [...root.querySelectorAll("*")].flatMap((element) => [
          ...(/^(a|br|strong|em|code|pre)$/i.test(element.tagName) ? [] : [element.tagName]),
          ...[...element.attributes]
            .filter(({ name, value }) => name !== "href" || !/^https?:/.test(value))
            .map(({ name, value }) => `${name}=${value}`),
        ]),
      );
      assert.equal(await ran(page), false, "the comment's script ran");
      assert.deepEqual(unsafe, []);
    });
  }

  test("an update keeps its formatting", async () => {
    const { page } = await open("/incident/7", {
      comments: ["**What happened:** it broke\n\n**Fix:** see [the docs](https://partner.openpb.org)"],
    });
    const comment = page.locator("article > p");
    await comment.waitFor();
    assert.deepEqual(await comment.locator("strong").allTextContents(), ["What happened:", "Fix:"]);
    assert.ok((await comment.locator("br").count()) > 0);
    assert.equal(await comment.locator("a").getAttribute("href"), "https://partner.openpb.org");
  });

  test("an issue without a status or maintenance label is not shown", async () => {
    const { page, requests } = await open("/incident/7", { labels: ["bug"], comments: ["hello"] });
    await page.getByText("No incident or maintenance notice has this number.").waitFor();
    assert.equal(await page.getByText("Test issue title").count(), 0);
    assert.equal(await page.locator("article").count(), 0);
    assert.ok(!requests.some((url) => url.includes("/comments")), "the comments were fetched");
  });

  test("a maintenance notice is shown", async () => {
    const { page } = await open("/incident/7", { labels: ["maintenance"], comments: ["hello"] });
    await page.locator("article").getByText("hello").waitFor();
    assert.equal(await page.getByText("Test issue title").count(), 1);
  });

  test("the content security policy blocks a handler that gets into the page", async () => {
    const { page, violations } = await open("/incident/7", { policy: true, comments: ["hello"] });
    await page.locator("article").waitFor();
    assert.deepEqual(violations, [], "the policy blocks the page itself");
    await page.evaluate((html) => {
      document.body.insertAdjacentHTML("beforeend", html);
    }, payloads["image handler"]);
    assert.equal(await ran(page), false);
    assert.ok(violations.length > 0);
  });

  for (const path of ["/", "/history/results-api", "/rate-limit-exceeded"]) {
    test(`the page works under the content security policy: ${path}`, async () => {
      const { page, violations } = await open(path, { policy: true });
      await page.locator("main h1, main h2").first().waitFor();
      if (path === "/") await page.locator("main article").first().waitFor();
      await page.waitForTimeout(500);
      assert.deepEqual(violations, []);
    });
  }
});
