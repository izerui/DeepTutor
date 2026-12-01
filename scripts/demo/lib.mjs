// Shared helpers for the recorded product demos (scripts/demo/run.sh).
//
// Every flow runs in its own browser context with video recording, a caption
// bar and a visible cursor, so the result can be watched without narration.
// Captions describe what the learner sees and which feature the step connects
// to; they never claim something the run did not verify.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = await import(path.join(repo, "web/node_modules/playwright/index.mjs"));

export const FRONT = process.env.FRONT;
export const STAGE = process.env.STAGE;
export const OUT = path.resolve(process.env.DEMO_OUT || path.join(STAGE, "demos"));
export const PASSWORD = "Demo-only-password-2026!";
const zh = JSON.parse(fs.readFileSync(path.join(repo, "web/locales/zh/app.json"), "utf8"));

/** The Chinese interface text for an English source string. */
export const T = (key) => (typeof zh[key] === "string" ? zh[key] : key);

const VIEWPORT = { width: 1280, height: 800 };

const OVERLAY = `
(() => {
  if (window.__demoOverlay) return;
  window.__demoOverlay = true;
  const mount = () => {
    if (!document.body) return requestAnimationFrame(mount);
    const style = document.createElement("style");
    style.textContent = \`
      #__demo-caption { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%);
        max-width: min(980px, 92vw); padding: 12px 22px; border-radius: 12px; z-index: 2147483646;
        background: rgba(17, 24, 39, .92); color: #fff; font: 600 19px/1.5 -apple-system, "PingFang SC", sans-serif;
        box-shadow: 0 8px 30px rgba(0,0,0,.25); pointer-events: none; text-align: center; }
      #__demo-caption small { display: block; font-weight: 400; font-size: 14px; color: #a7f3d0; margin-top: 2px; }
      #__demo-caption:empty { display: none; }
      #__demo-cursor { position: fixed; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%;
        background: rgba(239, 68, 68, .35); border: 2px solid rgba(239, 68, 68, .9); z-index: 2147483647;
        pointer-events: none; transition: transform .12s ease; left: -40px; top: -40px; }
      #__demo-cursor.down { transform: scale(.6); background: rgba(239, 68, 68, .75); }
    \`;
    document.head.appendChild(style);
    const caption = document.createElement("div");
    caption.id = "__demo-caption";
    const cursor = document.createElement("div");
    cursor.id = "__demo-cursor";
    document.body.append(caption, cursor);
    const saved = sessionStorage.getItem("__demo-caption");
    if (saved) caption.innerHTML = saved;
    addEventListener("mousemove", (e) => { cursor.style.left = e.clientX + "px"; cursor.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", () => cursor.classList.add("down"), true);
    addEventListener("mouseup", () => cursor.classList.remove("down"), true);
  };
  mount();
  window.__demoCaption = (html) => {
    sessionStorage.setItem("__demo-caption", html);
    const el = document.getElementById("__demo-caption");
    if (el) el.innerHTML = html;
  };
})();
`;

let browser;
export async function launch() {
  browser = await chromium.launch({ channel: "chrome", slowMo: 120 });
  return browser;
}
export async function closeBrowser() {
  await browser?.close();
}

const escape = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

/** API-only session for setup work that is not part of what the viewer watches. */
export async function apiSession(username, { register = true } = {}) {
  const ctx = await browser.newContext();
  const api = ctx.request;
  if (register) {
    const r = await api.post(`${FRONT}/api/auth/register`, { data: { username, password: PASSWORD } });
    if (!r.ok() && r.status() !== 409 && r.status() !== 400) throw new Error(`register ${username}: ${r.status()} ${await r.text()}`);
  }
  await json(await api.post(`${FRONT}/api/auth/login`, { data: { username, password: PASSWORD } }));
  return { ctx, api, username };
}

export async function json(response) {
  if (!response.ok()) throw new Error(`${response.url()} -> ${response.status()} ${await response.text()}`);
  return response.json();
}

/**
 * A recorded flow. `steps` collects the captions with a screenshot each, so the
 * static page can show the flow as a storyboard next to the video.
 */
export class Flow {
  constructor(id, title, summary) {
    Object.assign(this, { id, title, summary, steps: [], links: [], ok: true, error: "" });
    this.dir = path.join(OUT, id);
    fs.rmSync(this.dir, { recursive: true, force: true });
    fs.mkdirSync(this.dir, { recursive: true });
  }

  /** Open a recorded browser window logged in as `session.username`. */
  async open(session) {
    this.ctx = await browser.newContext({
      locale: "zh-CN", viewport: VIEWPORT,
      recordVideo: { dir: this.dir, size: VIEWPORT },
      storageState: await session.ctx.storageState(),
    });
    await this.ctx.addInitScript(() => {
      localStorage.setItem("deeptutor-language", "zh");
      localStorage.setItem("deeptutor-response-language", "zh");
    });
    await this.ctx.addInitScript(OVERLAY);
    this.page = await this.ctx.newPage();
    this.page.setDefaultTimeout(90000);
    return this.page;
  }

  /** Switch the recorded window to another account (same video). */
  async loginAs(session) {
    const state = await session.ctx.storageState();
    await this.ctx.clearCookies();
    await this.ctx.addCookies(state.cookies);
    this.who = session.username;
  }

  async visit(route) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        await this.page.goto(`${FRONT}${route}`, { waitUntil: "load", timeout: 240000 });
        break;
      } catch (error) {
        if (attempt >= 2 || !String(error).includes("ERR_ABORTED")) throw error;
        await this.page.waitForTimeout(3000);
      }
    }
    await this.page.waitForTimeout(1500);
  }

  /**
   * Show a caption, wait so a viewer can read it, and keep a storyboard frame.
   * `feature` names the feature this step hands over to, if any.
   */
  async say(text, { feature = "", hold = 2600, shot = true } = {}) {
    const html = escape(text) + (feature ? `<small>→ ${escape(feature)}</small>` : "");
    await this.page.evaluate((h) => window.__demoCaption?.(h), html).catch(() => {});
    await this.page.waitForTimeout(hold);
    if (shot) {
      const file = `${String(this.steps.length + 1).padStart(2, "0")}.png`;
      await this.page.screenshot({ path: path.join(this.dir, file) });
      this.steps.push({ text, feature, image: file });
    }
  }

  /** Move the visible cursor onto a target before clicking it. */
  async click(locator, { hold = 600 } = {}) {
    await locator.waitFor({ state: "visible" });
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (box) {
      await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 18 });
      await this.page.waitForTimeout(hold);
    }
    await locator.click();
  }

  async type(locator, text) {
    await this.click(locator, { hold: 300 });
    await locator.pressSequentially(text, { delay: 45 });
  }

  /**
   * Type into the composer and send. The dev server's double mount can drop the
   * first send of a new conversation (production does not); retry once, as a
   * learner would.
   */
  async send(text) {
    const box = this.page.locator("textarea").first();
    await this.type(box, text);
    await box.press("Enter");
    await this.page.waitForTimeout(4000);
    const retry = this.page.getByRole("button", { name: T("Retry"), exact: true });
    if (await retry.isVisible().catch(() => false)) await this.click(retry);
  }

  /** A link to another flow, shown on the page as "this connects to …". */
  link(flowId, why) {
    this.links.push({ flowId, why });
  }

  async finish(error) {
    if (error) {
      this.ok = false;
      this.error = String(error.message || error).split("\n")[0];
      console.log(`FAIL  ${this.id}: ${this.error}`);
      console.log(String(error.stack || "").split("\n").filter((l) => l.includes("/flows/")).join("\n"));
      await this.page?.screenshot({ path: path.join(this.dir, "failure.png") }).catch(() => {});
    } else {
      console.log(`PASS  ${this.id} (${this.steps.length} steps)`);
    }
    const video = this.page?.video();
    await this.ctx?.close();
    if (video) {
      const webm = await video.path();
      const target = path.join(this.dir, "demo.webm");
      fs.renameSync(webm, target);
      this.video = "demo.webm";
    }
    return {
      id: this.id, title: this.title, summary: this.summary, ok: this.ok, error: this.error,
      steps: this.steps, links: this.links, video: this.video,
    };
  }
}
