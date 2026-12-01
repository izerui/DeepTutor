// Recorded product demos. Run through scripts/demo/run.sh (fresh synthetic stage),
// or against a stage left running by KEEP=1:
//   STAGE=/tmp/deeptutor-learning-e2e.XXXX FRONT=http://127.0.0.1:13882 node scripts/demo/demo.mjs
// DEMO_FLOWS=market,loop limits which flows run; results merge into the manifest.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { OUT, apiSession, closeBrowser, json, launch, FRONT } from "./lib.mjs";
import { buildPage } from "./page.mjs";
import { marketFlow } from "./flows/market.mjs";
import { loopFlow } from "./flows/loop.mjs";
import { chatFlow } from "./flows/chat.mjs";
import { notesFlow } from "./flows/notes.mjs";

const FLOWS = { market: marketFlow, loop: loopFlow, chat: chatFlow, notes: notesFlow };
const wanted = (process.env.DEMO_FLOWS || Object.keys(FLOWS).join(",")).split(",").filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });

await launch();
const run = Date.now().toString(36).slice(-4);
// The first account on a fresh stage becomes the administrator.
const first = await (await fetch(`${FRONT}/api/auth/is_first_user`)).json().catch(() => ({}));
const admin = await apiSession("admin", { register: first.is_first_user === true });
const me = await json(await admin.api.get(`${FRONT}/api/auth/profile`));
if (me.role !== "admin") throw new Error("The demo stage's first account is not an administrator.");
const people = {
  admin,
  author: await apiSession(`wang-${run}`),
  learner: await apiSession(`lin-${run}`),
};
// Off camera: the administrator lets both accounts use the (scripted) model,
// as a real administrator would before chat and tutoring unlock.
for (const person of [people.author, people.learner]) {
  const profile = await json(await person.api.get(`${FRONT}/api/auth/profile`));
  await json(await admin.api.put(`${FRONT}/api/multi-user/users/${profile.id}/grants`, {
    data: { grant: { models: { llm: [{ profile_id: "mock", model_ids: ["mock-m"] }] } } },
  }));
}

const manifestFile = path.join(OUT, "manifest.json");
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, "utf8")) : { flows: {} };
for (const id of wanted) {
  if (!FLOWS[id]) throw new Error(`Unknown flow ${id}`);
  const result = await FLOWS[id](people);
  // Safari plays WebM unreliably; keep an H.264 copy when ffmpeg is installed.
  if (result.video) {
    const dir = path.join(OUT, id);
    const made = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(dir, result.video),
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "28", "-movflags", "+faststart", path.join(dir, "demo.mp4")]);
    // MP4 plays everywhere and is about a fifth of the size: keep only it.
    if (made.status === 0) {
      fs.rmSync(path.join(dir, result.video));
      result.video = "demo.mp4";
    }
  }
  manifest.flows[id] = result;
}
manifest.generated_at = new Date().toISOString();
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
buildPage(manifest, OUT);
await closeBrowser();

const failed = wanted.filter((id) => !manifest.flows[id].ok);
console.log(`\n${wanted.length - failed.length}/${wanted.length} flows recorded. Page: ${path.join(OUT, "index.html")}`);
process.exit(failed.length ? 1 : 0);
