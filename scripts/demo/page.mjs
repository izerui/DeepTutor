// Builds the static demo page (index.html) from the recorded flows' manifest.
import fs from "node:fs";
import path from "node:path";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const ORDER = ["market", "loop", "chat", "notes"];

export function buildPage(manifest, out) {
  const flows = ORDER.filter((id) => manifest.flows[id]).map((id) => manifest.flows[id])
    .concat(Object.values(manifest.flows).filter((f) => !ORDER.includes(f.id)));
  const titles = Object.fromEntries(flows.map((f) => [f.id, f.title]));
  const toc = flows.map((f) => `<li><a href="#${esc(f.id)}">${esc(f.title)}</a></li>`).join("");
  const sections = flows.map((f, i) => {
    const media = f.video
      ? `<video controls preload="metadata" playsinline poster="${esc(f.id)}/${esc(f.steps[0]?.image || "")}">
           <source src="${esc(f.id)}/${esc(f.video)}" type="${f.video.endsWith(".mp4") ? "video/mp4" : "video/webm"}">
         </video>`
      : "";
    const steps = f.steps.map((s, n) => `
      <li>
        <a class="frame" href="${esc(f.id)}/${esc(s.image)}" target="_blank" rel="noopener">
          <img src="${esc(f.id)}/${esc(s.image)}" alt="第 ${n + 1} 步：${esc(s.text)}" loading="lazy" width="1280" height="800">
        </a>
        <p>${esc(s.text)}</p>
        ${s.feature ? `<p class="feature">连到：${esc(s.feature)}</p>` : ""}
      </li>`).join("");
    const links = f.links.filter((l) => titles[l.flowId]).map((l) =>
      `<li><a href="#${esc(l.flowId)}">${esc(titles[l.flowId])}</a>：${esc(l.why)}</li>`).join("");
    const status = f.ok ? "" : `<p class="fail">这段演示没有跑完：${esc(f.error)}。下面只显示跑到的步骤。</p>`;
    return `
    <section id="${esc(f.id)}" tabindex="-1">
      <h2><span class="num">${i + 1}</span>${esc(f.title)}</h2>
      <p class="summary">${esc(f.summary)}</p>
      ${status}
      ${media}
      ${links ? `<div class="links"><strong>和其他流程的关联</strong><ul>${links}</ul></div>` : ""}
      <h3>分步截图</h3>
      <ol class="steps">${steps}</ol>
    </section>`;
  }).join("");

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>DeepTutor 功能流程演示</title>
<style>
:root {
  --bg: #F1EFEC; --panel: #FEFDFD; --text: #1D1A18; --muted: #675E58; --line: #E1DDD9; --accent: #A74F0C; --soft: #FCF3EE;
  @media (prefers-color-scheme: dark) {
    --bg: #16110E; --panel: #1F1814; --text: #EFE6DC; --muted: #A8978A; --line: #2E2520; --accent: #E0955A; --soft: #2A1F18;
  }
  color-scheme: light dark;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text);
  font: 16px/1.7 -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
main { max-width: 72rem; margin: 0 auto; padding: 2rem 1.5rem 5rem; }
header h1 { margin: 0 0 .3rem; font-size: 1.9rem; }
header p { margin: 0 0 .5rem; color: var(--muted); }
nav ol { display: flex; flex-wrap: wrap; gap: .5rem; list-style: none; padding: 0; margin: 1.2rem 0 0; }
nav a { display: block; padding: .35rem .9rem; border: 1px solid var(--line); border-radius: 999px; text-decoration: none; color: var(--text); background: var(--panel); }
section { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--line); }
section:focus { outline: none; }
h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.4rem; margin: 0 0 .4rem; }
.num { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; background: var(--accent); color: var(--bg); font-size: 1rem; }
.summary { color: var(--muted); margin: 0 0 1rem; }
video { width: 100%; border-radius: 12px; border: 1px solid var(--line); background: #000; display: block; }
.links { background: var(--soft); border-radius: 10px; padding: .8rem 1.1rem; margin: 1rem 0; }
.links ul { margin: .3rem 0 0; padding-inline-start: 1.2rem; }
.fail { background: #fdecea; color: #8a1c13; padding: .6rem 1rem; border-radius: 8px; }
a { color: var(--accent); }
h3 { font-size: 1.05rem; margin: 1.5rem 0 .6rem; }
ol.steps { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1rem; counter-reset: s; }
ol.steps li { counter-increment: s; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: .6rem; }
ol.steps img { width: 100%; height: auto; border-radius: 6px; display: block; }
ol.steps p { margin: .5rem 0 0; font-size: .93rem; }
ol.steps p:first-of-type::before { content: counter(s) ". "; font-weight: 700; color: var(--accent); }
.feature { color: var(--accent); font-size: .85rem !important; }
footer { color: var(--muted); font-size: .85rem; margin-top: 3rem; }
</style>
</head>
<body>
<main>
  <header>
    <h1>DeepTutor 功能流程演示</h1>
    <p>每段都是在真实浏览器里自动操作平台录下来的：红点是鼠标，底部是说明字幕，绿色小字表示这一步连到哪个功能。</p>
    <p>演示用的是临时账号、假数据和脚本模拟的 AI 回答，不是真实模型的输出。</p>
    <nav aria-label="流程"><ol>${toc}</ol></nav>
  </header>
  ${sections}
  <footer>生成时间：${esc(manifest.generated_at)}。重新生成：<code>bash scripts/demo/run.sh</code></footer>
</main>
</body>
</html>`;
  fs.writeFileSync(path.join(out, "index.html"), html);
}
