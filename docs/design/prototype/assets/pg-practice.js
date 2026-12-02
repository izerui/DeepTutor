"use strict";
/* ===== 5 练习 · 错题复习：今日复习一题一题过，右边看这道题的来历和掌握证据 ===== */
const PR = { tab: "today", pick: null, done: false };

PAGES.practice = {
  render(el) {
    el.innerHTML = `${topnav("practice")}
    <div class="bwrap">
      <aside class="side pr-side">
        <div class="g">练习</div>
        ${[["today", "clock", "今日复习", "3"], ["bank", "list", "题库", "128"], ["wrong", "flag", "错题", "4"], ["sets", "cards", "练习集", "2"], ["stats", "chart", "练习统计", ""]].map((t) => `<button class="${t[0] === PR.tab ? "on" : ""}" data-a="pr-tab" data-k="${t[0]}">${ic(t[1], 16)}<span style="flex:1">${t[2]}</span>${t[3] ? `<span class="muted small">${t[3]}</span>` : ""}</button>`).join("")}
        <div class="pr-scope"><div class="muted small">复习范围</div><select class="inp" style="height:34px;margin-top:6px"><option>全部科目</option><option>只看高等数学</option><option>全部学习空间</option></select></div>
        <button class="btn ghost sm" style="margin:14px 12px 0;width:calc(100% - 24px)" data-a="pr-import">${ic("upload", 14)}导入题目</button>
      </aside>
      <main class="main pr-main" id="pr-main"></main>
    </div>`;
    this.main();
  },

  main() {
    const box = document.getElementById("pr-main");
    box.classList.toggle("in-focus", PR.tab === "today");
    box.classList.toggle("in-over", PR.tab !== "today");
    if (PR.tab !== "today") {
      const t = { bank: "题库", wrong: "错题", sets: "练习集", stats: "练习统计" }[PR.tab];
      const rows = PR.tab === "sets"
        ? [["英语一阅读真题 2010–2024", "我加入的 · 最好成绩 14 / 20", "再做一次"], ["高数每日一题 · 12 月", "我加入的 · 已做 8 / 31", "开始"]]
        : PR.tab === "stats" ? [] : [["求 y = x<sup>x</sup> 的导数", "高等数学 · 求导法则 · 错 2 次", "练一次"], ["由 xy = e<sup>x+y</sup> 求 y′", "高等数学 · 隐函数求导 · 错 1 次", "练一次"], ["行列式按第 2 行展开的符号", "线性代数 · 行列式 · 错 1 次", "练一次"], ["长难句：calling… 作主语", "考研英语 · 阅读 Unit 3 · 错 1 次", "练一次"]];
      box.innerHTML = `<div class="ph"><h1>${t}</h1><span class="muted">${PR.tab === "stats" ? "近 30 天" : "所有地方做过的题都会汇到这里"}</span></div>
        ${PR.tab === "stats" ? `<div class="grid2" style="grid-template-columns:repeat(4,1fr)">${[["84", "本周答题"], ["71%", "正确率"], ["12", "错题已结案"], ["5", "知识点掌握"]].map((s) => `<div class="stat"><div class="n">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>
          <div class="card" style="margin-top:16px;padding:20px"><div style="font-weight:600;margin-bottom:12px">每天答题数</div><div class="pr-bars">${[6, 12, 9, 0, 14, 11, 18, 7, 10, 15, 13, 9, 16, 12].map((v) => `<i style="height:${v * 6 + 4}px"></i>`).join("")}</div></div>`
        : `<div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>题目</th><th>来源</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr class="click"><td style="font-weight:500">${r[0]}</td><td class="muted">${r[1]}</td><td style="text-align:right"><button class="btn sm ghost" data-a="pr-tab" data-k="today">${r[2]}</button></td></tr>`).join("")}</tbody></table></div>`}`;
      return;
    }
    box.innerHTML = `<div class="pr-grid">
      <section class="pr-card card">
        <div class="pr-top"><span class="tag warn">到期复习</span><span class="muted small">今日复习 1 / 3 · 高等数学 · 两个重要极限</span><div class="prog" style="margin-left:auto;width:140px"><i style="width:33%"></i></div></div>
        <div class="pr-q">求极限　lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup></div>
        <div class="pr-opts" id="pr-opts">${["1", "e", "e<sup>2</sup>", "2"].map((o, i) => `<button class="opt pr-opt" data-a="pr-pick" data-i="${i}"><span class="pr-l">${String.fromCharCode(65 + i)}</span><span>${o}</span></button>`).join("")}</div>
        <div class="pr-ft" id="pr-ft">
          <button class="btn dis" id="pr-sub" data-a="pr-submit">提交并查看答案</button>
          <button class="btn ghost" data-a="toast" data-m="已跳过，本轮最后再出">暂时跳过</button>
          <span class="muted small" style="margin-left:auto">也可以用自己的话写过程</span>
        </div>
        <div id="pr-res"></div>
      </section>
      <section class="pr-next">
        <div class="pr-h" style="margin:0 0 8px">接下来</div>
        ${[["calc", "无穷小的比较", "到期复习 · 高等数学"], ["linear", "行列式按第 2 行展开的符号", "到期复习 · 线性代数"], ["calc", "求 y = x<sup>x</sup> 的导数", "未结错题 · 高等数学 · 做完今日复习再练"]].map((r, i) => `<div class="pr-ni">${av(r[0], 28)}<div style="flex:1"><div style="font-weight:500">${r[1]}</div><div class="muted small">${r[2]}</div></div><span class="muted small">${i < 2 ? (i + 2) + " / 3" : "错题"}</span></div>`).join("")}
      </section>

      <aside class="pr-aside">
        <div class="card pr-box"><div class="pr-h">这道题的来历</div>
          <div class="row" style="gap:10px">${av("calc", 34)}<div><div style="font-weight:600">掌握路径 · 第 2 关</div><div class="muted small">高等数学 › 函数、极限与连续</div></div></div>
          <div class="pr-tl">
            <div class="pr-ti bad"><span></span><div><b>11 月 20 日 · 答错</b><div class="muted small">把 1/x 当常数直接代入</div></div></div>
            <div class="pr-ti ok"><span></span><div><b>11 月 26 日 · 答对</b><div class="muted small">复习 1 次</div></div></div>
            <div class="pr-ti cur"><span></span><div><b>今天 · 第 2 次复习</b><div class="muted small">再答对就结案</div></div></div>
          </div>
        </div>
        <div class="card pr-box"><div class="pr-h">知识点掌握</div>
          <div class="row" style="justify-content:space-between"><b style="font-weight:600">两个重要极限</b><span class="tag ok">掌握了</span></div>
          <div class="pr-ev">${["对", "错", "对", "对", ""].map((x) => `<i class="${x === "对" ? "ok" : x === "错" ? "bad" : ""}">${x}</i>`).join("")}</div>
          <div class="muted small">最近 4 次作答 3 次对。今天这次的结果会记进来：答对排到 12 月 8 日复习，答错明天再练。</div>
        </div>
      </aside>
    </div>`;
  },
};

Object.assign(HANDLERS, {
  "pr-tab": (b) => {
    PR.tab = b.dataset.k;
    PR.done = false; PR.pick = null;
    document.querySelectorAll(".pr-side button[data-k]").forEach((x) => x.classList.toggle("on", x.dataset.k === PR.tab));
    PAGES.practice.main();
  },
  "pr-pick": (b) => {
    if (PR.done) return;
    PR.pick = +b.dataset.i;
    document.querySelectorAll(".pr-opt").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("pr-sub").classList.remove("dis");
  },
  "pr-submit": () => {
    if (PR.pick === null || PR.done) return;
    PR.done = true;
    const ok = PR.pick === 2;
    document.querySelectorAll(".pr-opt").forEach((x, i) => { if (i === 2) x.classList.add("right"); else if (i === PR.pick) x.classList.add("wrong"); });
    document.getElementById("pr-ft").style.display = "none";
    document.getElementById("pr-res").innerHTML = `<div class="pr-result ${ok ? "ok" : "bad"} rise">
      <div class="row" style="gap:8px"><span class="tag ${ok ? "ok" : "bad"}">${ok ? "答对了" : "还差一点"}</span><span class="muted small">${ok ? "这道错题达到结案条件" : "错因已记下，这道题留在错题里"}</span></div>
      <div class="pr-sol"><div class="muted small">解析</div>
        <div>凑成第二个重要极限的形式：(1 + 2x)<sup>1/x</sup> = [(1 + 2x)<sup>1/(2x)</sup>]<sup>2</sup> → e<sup>2</sup>。</div>
        ${ok ? "" : `<div class="hm-why" style="margin-top:10px">${ic("flag", 15)}<span>这次的错因：${PR.pick === 1 ? "没注意指数是 1/x 而不是 1/(2x)，少了平方" : "还是把 1/x 当成常数代入了"}。和 11 月 20 日是同一类错。</span></div>`}
      </div>
      <div class="row" style="gap:8px;margin-top:16px">
        ${ok ? `<button class="btn" data-a="pr-next">我已掌握 · 下一题</button><button class="btn ghost" data-a="pr-again">本轮再练一次</button>`
        : `<button class="btn" data-a="pr-again">本轮再练一次</button><button class="btn ghost" data-a="pr-next">稍后再练</button><button class="btn ghost" data-a="go" data-p="chat">问导师</button>`}
        <span class="muted small" style="margin-left:auto">下次复习：${ok ? "12 月 8 日" : "明天"}</span>
      </div></div>`;
    toast(ok ? "错题已结案，历史记录保留" : "已记下错因，明天再练", ok);
  },
  "pr-again": () => { PR.done = false; PR.pick = null; PAGES.practice.main(); toast("这道题放到本轮最后再出一次"); },
  "pr-next": () => toast("原型只做了第 1 题"),
  "pr-import": () => openModal(`<h3>导入题目</h3><p class="muted">用表格导入自己的题，导入后可以挂到科目和知识点上。</p>
    <div class="rd-drop">${ic("upload", 22)}<div>拖 Excel 或 CSV 到这里</div></div>
    <div class="mfoot"><button class="btn ghost" data-a="toast" data-m="原型：下载模板" style="margin-right:auto">下载模板</button><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">导入</button></div>`),
});
