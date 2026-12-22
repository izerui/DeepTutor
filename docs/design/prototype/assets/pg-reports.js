"use strict";
/* ===== 学习报告 /reports：我做的课程和精通之路，每项一行，点进去看只读的学习报告 =====
   作者只看进度，不管人（AGENTS.md「产品定位与角色」）。单项报告本身在「我的课程 › 创作 › 学习报告」。
   ?empty=1 看空状态。 */
const RP_ITEMS = [
  { k: "calc", type: "课程", n: "考研数学一 · 强化 60 讲", st: ["已上架", "ok"], learners: 128, recent: 9 },
  { k: "linear", type: "精通之路", n: "两个重要极限", st: ["已上架", "ok"], learners: 46, recent: 3 },
  { k: "viz", type: "课程", n: "线性代数 30 天打底", st: ["已下架", "line"], learners: 12, recent: 0 },
];

PAGES.reports = {
  render(el) {
    const empty = new URLSearchParams(location.search).get("empty") === "1";
    const rows = empty ? [] : RP_ITEMS;
    el.innerHTML = `${topnav("reports")}
    <main class="pbody rp-wrap">
      <header class="rp-head"><h1>学习报告</h1>
        <p>你做的课程和精通之路有谁在学、学到哪里。只读，看不到学习者的私下学习、聊天和笔记。</p></header>
      ${rows.length ? `<ul class="rp-list card">${rows.map((r) => `<li>
        <a href="courses.html">${av(r.k, 36)}
          <span class="rp-main"><b>${r.n}</b><small>${r.type} · ${r.learners} 人在学${r.recent ? ` · 最近 7 天新加入 ${r.recent} 人` : ""}</small></span>
          <span class="tag ${r.st[1]}">${r.st[0]}</span>
          <span class="rp-go">看报告${ic("chev", 14)}</span></a></li>`).join("")}</ul>`
      : `<div class="card rp-empty">${ic("chart", 24)}<b>还没有可以看报告的内容</b>
          <span>把你做的课程或精通之路上架到学习市场，有人加入后，这里就能看到大家的进度。</span>
          <a class="btn ghost" href="courses.html">去我的课程</a></div>`}
    </main>`;
  },
};
