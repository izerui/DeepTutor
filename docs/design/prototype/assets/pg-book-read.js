"use strict";
/* ===== 书籍 · 逐页阅读：左目录与本章进度，中间书页（正文 / 插图 / 交互页 / 随堂测验 / 闪卡），右边问本页 ===== */
const BR = {
  ch: 2, // 第 3 章（下标）
  page: 0,
  favs: {},
  m: [1, 1, 0, 1], // 交互页矩阵 a b c d
  quiz: {},
  card: 0,
  flip: false,
  cardDone: [],
  gen: null, // 正在生成的章节下标
  vid: "a", // 动画讲解块的原型方案：a 播放器 + 要点，b 播放器 + 讲稿，c 收起成一行
  vt: 0, // 动画播放到的秒数
  playing: false,
  vopen: false, // 方案 c 是否已展开
};

/* 动画讲解（书里的视频块）：一段 1:24 的剪切变换讲解，旁白分四段 */
const BR_VID = { title: "动画 3-1　剪切变换：把正方形一步步推成平行四边形", len: 84 };
const BR_VSEG = [
  [0, "先看单位正方形和它的两条边 i、j。"],
  [18, "把 j 往右推，i 不动：这一步就是剪切。"],
  [46, "网格线仍然平行且等距，所以它是线性变换。"],
  [70, "面积没有变：det A = 1。"],
];

const BR_CH = [
  ["向量与线性组合", "read"],
  ["矩阵与矩阵运算", "read"],
  ["线性变换", "cur"],
  ["行列式的几何意义", "ok"],
  ["逆矩阵与线性方程组", "ok"],
  ["特征值与特征向量", "fail"],
  ["相似对角化", "todo"],
  ["实对称矩阵", "todo"],
  ["二次型", "todo"],
];
const BR_PAGES = [
  ["3.1 什么是线性变换", "讲解 · 插图"],
  ["3.2 拖一拖：矩阵的四个数", "交互页面"],
  ["3.3 随堂测验", "2 道题"],
  ["3.4 闪卡", "3 张"],
];
const BR_DONE = [true, false, false, false];

const BR_QUIZ = [
  { q: "矩阵 <span class=\"br-mx\">[ 0 −1 ; 1 0 ]</span> 对平面做了什么？", o: ["逆时针旋转 90°", "关于 x 轴翻转", "沿 x 方向剪切", "把平面压成一条直线"], a: 0, why: "看两列：i 变成 (0, 1)，j 变成 (−1, 0)，两个基向量都逆时针转了 90°，长度不变。" },
  { q: "若 det A = 0，单位正方形经过 A 变换后会怎样？", o: ["面积不变", "被压成线段或一个点", "只是翻了个面", "面积变成原来的 2 倍"], a: 1, why: "|det A| 是面积的放大倍数。det A = 0 说明两列共线，正方形被压扁成线段（或点），所以 A 不可逆。" },
];
const BR_CARDS = [
  ["线性变换要满足哪两个条件？", "可加性 T(u + v) = T(u) + T(v)；齐次性 T(cu) = cT(u)。合起来：保持线性组合。"],
  ["2×2 矩阵的两列分别是什么？", "第一列是 i = (1, 0) 变换后的位置，第二列是 j = (0, 1) 变换后的位置。"],
  ["det A 的几何意义是什么？", "单位正方形变换后的有向面积：绝对值是面积放大倍数，负号表示翻转了方向。"],
];

(function brStyle() {
  const s = document.createElement("style");
  s.textContent = `
  .br-toc{width:272px}
  .br-ch{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;width:calc(100% - 20px);margin:0 10px;text-align:left;font-size:14px}
  .br-ch:hover{background:var(--hover)}
  .br-ch .n{width:22px;color:var(--sub);font-size:12px;flex:none}
  .br-ch .st{margin-left:auto;font-size:12px;color:var(--sub);flex:none;display:inline-flex;align-items:center;gap:3px}
  .br-ch .st.ok{color:var(--ok)}.br-ch .st.bad{color:var(--bad)}.br-ch .st.run{color:var(--warnt)}
  .br-pgs{margin:4px 10px 8px 44px;border-left:2px solid var(--line);padding-left:8px}
  .br-pg{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;width:100%;text-align:left;font-size:13px;color:var(--text)}
  .br-pg:hover{background:var(--hover)}
  .br-pg .d{width:8px;height:8px;border-radius:50%;border:1.5px solid var(--strong);flex:none}
  .br-pg .d.ok{background:var(--ok);border-color:var(--ok)}
  .br-prog{margin:auto 14px 0;padding:14px 4px 16px;border-top:1px solid var(--line)}
  .br-paper{position:relative;width:660px;margin:0 auto;background:var(--soft);border:1px solid var(--line);border-radius:8px;box-shadow:0 10px 30px rgba(60,50,30,.07);padding:40px 52px 36px;font-family:var(--serif);font-weight:400;font-size:16px;line-height:1.95;color:var(--ink);min-height:640px}
  .br-paper h2{font-family:var(--serif);font-size:26px;margin:0 0 18px;line-height:1.3}
  .br-paper p{margin:0 0 16px}
  .br-paper .math{font-family:"Times New Roman",var(--serif);font-style:italic}
  .br-def{background:var(--soft);border-left:3px solid var(--ok);border-radius:8px;padding:12px 18px;margin:6px 0 20px;font-size:15px}
  .br-def b{font-family:var(--sans);font-size:12.5px;color:var(--ok);display:block;margin-bottom:2px;font-weight:600}
  .br-fig{margin:6px 0 18px;text-align:center}
  .br-fig figcaption{font-family:var(--sans);font-size:12.5px;color:var(--sub);margin-top:4px}
  .br-pn{position:absolute;top:16px;right:22px;font-family:var(--sans);font-size:12px;color:var(--sub)}
  .br-pager{margin:18px auto 0;width:660px}
  .br-pnav{display:flex;align-items:center;justify-content:center;gap:14px}
  .br-dots{display:flex;gap:6px}
  .br-dots button{width:26px;height:6px;border-radius:999px;background:var(--line)}
  .br-dots button.on{background:var(--ink)}
  .br-inter{display:grid;grid-template-columns:320px 1fr;gap:22px;align-items:start;font-family:var(--sans);font-size:14px;line-height:1.6}
  .br-svgbox{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
  .br-sl{display:grid;grid-template-columns:24px 1fr 44px;align-items:center;gap:10px;margin-bottom:8px}
  .br-sl b{font-family:"Times New Roman",serif;font-style:italic;font-size:17px;font-weight:400}
  .br-sl input{accent-color:var(--btn);width:100%}
  .br-sl span{font-variant-numeric:tabular-nums;text-align:right;font-size:13.5px}
  .br-mxbox{display:flex;align-items:center;gap:12px;background:var(--soft);border-radius:12px;padding:12px 14px;margin:12px 0}
  .br-mtx{display:grid;grid-template-columns:auto auto;gap:2px 16px;padding:4px 10px;border-left:2px solid var(--ink);border-right:2px solid var(--ink);border-radius:5px;font-family:"Times New Roman",serif;font-size:18px;font-variant-numeric:tabular-nums}
  .br-mx{font-family:"Times New Roman",serif;white-space:nowrap}
  .br-q{border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:14px;font-family:var(--sans);font-size:15px;line-height:1.6;background:var(--card)}
  .br-q .qt{font-weight:600;margin-bottom:10px;font-size:15px}
  .br-q .opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .br-q .opt{font-size:14px}
  .br-q .why{margin-top:12px;background:var(--inset);border:1px solid var(--line2);border-radius:10px;padding:10px 14px;font-size:13.5px}
  .br-fc{perspective:1200px;height:240px;margin:6px 0 16px;cursor:pointer}
  .br-fc .in{position:relative;width:100%;height:100%;transition:transform .45s;transform-style:preserve-3d}
  .br-fc.flip .in{transform:rotateY(180deg)}
  .br-fc .fa{position:absolute;inset:0;backface-visibility:hidden;border:1px solid var(--line);border-radius:16px;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:26px 40px;text-align:center;box-shadow:0 8px 20px rgba(60,50,30,.06)}
  .br-fc .fb{transform:rotateY(180deg);background:var(--okbg);border-color:var(--goodline)}
  .br-fc .fa .t{font-size:20px;font-weight:700;line-height:1.5}
  .br-fc .fb .t{font-size:17px;font-weight:400;line-height:1.8}
  .br-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;min-height:520px;font-family:var(--sans)}
  .br-skel{height:16px;border-radius:999px;margin-bottom:14px;background:linear-gradient(90deg,var(--hover) 0%,var(--bg) 40%,var(--hover) 80%);background-size:200% 100%;animation:brsh 1.2s linear infinite}
  @keyframes brsh{to{background-position:-200% 0}}
  .br-pop{position:absolute;z-index:4;background:#1F1E1C;color:var(--inset);border-radius:12px;padding:5px;display:flex;gap:2px;box-shadow:0 12px 30px rgba(0,0,0,.22);font-family:var(--sans);font-size:13px;transform:translate(-50%,-100%)}
  .br-pop button{height:30px;padding:0 10px;border-radius:8px;display:inline-flex;align-items:center;gap:5px;color:var(--inset)}
  .br-pop button:hover{background:#3A3833}
  .br-saved{background:#FBEBB0;border-radius:3px}
  .br-bar .ibtn.on{color:var(--warnt)}
  .br-bar .ibtn[disabled]{opacity:.5;cursor:not-allowed}
  .br-bar .ibtn,.br-bar>div:first-child{white-space:nowrap}
  .br-chnav{display:flex;justify-content:space-between;margin:22px 0 0;padding-top:16px;border-top:1px solid var(--line)}
  .br-chnav button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 12px;border-radius:12px;text-align:left;max-width:300px}
  .br-chnav button:hover:not([disabled]){background:var(--hover)}
  .br-chnav button[disabled]{opacity:.4;cursor:not-allowed}
  .br-chnav .k{font-size:12px;color:var(--sub);display:flex;align-items:center;gap:4px}
  .br-side{width:390px}
  .br-vid{margin:6px 0 20px;font-family:var(--sans)}
  .br-vid .cap{font-size:12.5px;color:var(--sub);margin-top:6px;text-align:center}
  .br-vbox{position:relative;aspect-ratio:16/9;background:var(--soft);border:1px solid var(--line);border-radius:12px;overflow:hidden;cursor:pointer}
  .br-vbox:hover{border-color:var(--strong)}
  .br-vbox:hover .br-vplay{transform:translate(-50%,-50%) scale(1.06)}
  .br-vbox svg.sc{position:absolute;inset:0;width:100%;height:100%}
  .br-vplay{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:56px;height:56px;border-radius:50%;background:var(--btn);color:var(--contrast);display:grid;place-items:center;box-shadow:0 8px 22px rgba(0,0,0,.18)}
  .br-vtime{position:absolute;right:10px;bottom:10px;font-size:12px;padding:2px 8px;border-radius:6px;background:var(--card);color:var(--ink);font-variant-numeric:tabular-nums}
  .br-vbar{position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--line)}
  .br-vbar i{display:block;height:100%;background:var(--ok)}
  .br-vsay{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);max-width:86%;font-size:13.5px;padding:4px 10px;border-radius:8px;background:var(--card);color:var(--ink);text-align:center}
  .br-vpts{margin-top:12px;display:flex;flex-direction:column;gap:4px}
  .br-vpts button{display:flex;align-items:baseline;gap:10px;text-align:left;padding:6px 8px;border-radius:8px;font-size:14px;line-height:1.5}
  .br-vpts button:hover{background:var(--hover)}
  .br-vpts button.on{background:var(--okbg)}
  .br-vpts .t{font-size:12px;color:var(--sub);font-variant-numeric:tabular-nums;flex:none;width:34px}
  .br-vtwo{display:grid;grid-template-columns:1.35fr 1fr;gap:16px;align-items:start}
  .br-vtwo .br-vpts{margin-top:0;max-height:230px;overflow:auto}
  .br-vrow{display:flex;align-items:center;gap:14px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--card)}
  .br-vrow .th{position:relative;width:120px;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:var(--soft);flex:none}
  .br-vrow .th svg{position:absolute;inset:0;width:100%;height:100%}
  .br-proto{position:fixed;right:14px;bottom:14px;opacity:.9;z-index:95;display:flex;align-items:center;gap:4px;height:34px;padding:0 4px 0 12px;border-radius:999px;background:#2A2926;color:#EAE6DC;font-size:12.5px;font-family:var(--sans);box-shadow:0 6px 18px rgba(0,0,0,.18)}
  .br-proto button{height:26px;padding:0 10px;border-radius:999px;color:#EAE6DC;font-size:12.5px}
  .br-proto button.on{background:var(--bg);color:var(--ink)}
  .br-side .ccard{display:flex;flex-direction:column}
  `;
  document.head.appendChild(s);
})();

PAGES["book-read"] = {
  render(el) {
    el.innerHTML = `${topnav("books")}
    <div class="cwrap">
      <aside class="slist br-toc">
        <div style="padding:14px 14px 6px"><button class="ibtn" style="margin-left:-6px" data-a="go" data-p="books">${ic("back", 14)}书库</button>
          <div class="serif" style="font-size:17px;line-height:1.35;margin:8px 0 2px">线性代数：从几何看矩阵</div><div class="muted small">9 章 · 已生成 5 章 · 私有</div></div>
        <div class="sgrp">目录</div>
        <div style="flex:1;overflow:auto" id="br-toc"></div>
        <div class="br-prog" id="br-prog"></div>
      </aside>

      <main class="rd-main">
        <div class="rd-bar br-bar" id="br-bar"></div>
        <div class="rd-scroll" id="br-scroll"><article class="br-paper" id="br-paper"></article><div class="br-pager" id="br-pager"></div></div>
      </main>

      <aside class="cside br-side"><div class="ccard">
        <div class="ch-head">${av("reader", 32)}<div><div style="font-weight:600">本页导师</div><div class="muted small" id="br-chsub">只依据这本书回答，讲到哪页会标出来</div></div><button class="ibtn" style="margin-left:auto" data-a="br-clear" title="清空对话">${ic("refresh", 14)}</button></div>
        <div class="msgs" id="br-msgs" style="padding:16px 18px">
          <div class="m-me"><div class="ch-quote">${ic("quote", 13)}<span>把单位正方形变成平行四边形</span><span class="muted">3.1</span></div>为什么说矩阵的两列就决定了整个变换？</div>
          <div class="m-bot">${av("reader", 28)}<div class="bd"><div class="who">本页导师</div><div class="rd-ans">
            <p>因为任何向量都能写成 <span class="math">x</span>·i + <span class="math">y</span>·j。线性变换保持线性组合，所以只要知道 i、j 去了哪里，其他向量的去向就跟着定了 <a class="pg" data-a="br-goto" data-p="0">3.1</a>。</p>
            <p>图 3-1 里第一列 (1, 0) 是 i 的新位置，第二列 (1, 1) 是 j 的新位置，正方形就被推成了平行四边形。下一页可以自己拖一拖试试 <a class="pg" data-a="br-goto" data-p="1">3.2</a>。</p></div>
            <div class="mact"><button class="ibtn" data-a="toast" data-m="已存到笔记">${ic("note", 14)}存到笔记</button><button class="ibtn" data-a="toast" data-m="已收藏这段回答">${ic("star", 14)}收藏</button></div></div></div>
        </div>
        <div class="composer"><textarea id="br-in" placeholder="询问本页内容…"></textarea><div class="bar"><span class="ctxchip" id="br-ctx" style="height:26px">${ic("file", 13)}<span id="br-ctxn">3.1 什么是线性变换</span></span><button class="sendbtn" data-a="br-send" aria-label="发送">${ic("up", 16)}</button></div></div>
      </div></aside>
    </div>`;
    this.all();
  },

  all() { this.toc(); this.bar(); this.paper(); },

  toc() {
    const stx = { read: ["ok", ic("check", 12, 2.4) + "已读"], cur: ["run", "在读"], ok: ["", "已生成"], fail: ["bad", ic("warn", 12) + "失败"], todo: ["", "未生成"], run: ["run", '<span class="spin" style="width:11px;height:11px"></span>生成中'] };
    document.getElementById("br-toc").innerHTML = BR_CH.map((c, i) => {
      const s = stx[BR.gen === i ? "run" : c[1]];
      return `<button class="br-ch ${i === BR.ch ? "on" : ""}" data-a="br-ch" data-i="${i}"><span class="n">${i + 1}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c[0]}</span><span class="st ${s[0]}">${s[1]}</span></button>
        ${i === 2 && BR.ch === 2 ? `<div class="br-pgs">${BR_PAGES.map((p, j) => `<button class="br-pg ${j === BR.page ? "on" : ""}" data-a="br-goto" data-p="${j}"><span class="d ${BR_DONE[j] ? "ok" : ""}"></span>${p[0]}</button>`).join("")}</div>` : ""}`;
    }).join("");
    const done = BR_DONE.filter(Boolean).length;
    document.getElementById("br-prog").innerHTML = `<div class="row" style="justify-content:space-between"><span class="small" style="font-weight:600">本章进度</span><span class="muted small">${done} / 4 页 · 随堂题 ${Object.keys(BR.quiz).length} / 2</span></div><div class="prog" style="width:100%;margin-top:8px"><i style="width:${(done / 4) * 100}%"></i></div>`;
  },

  bar() {
    const c = BR_CH[BR.ch];
    const gened = c[1] === "read" || c[1] === "cur" || c[1] === "ok";
    const isMain = BR.ch === 2;
    document.getElementById("br-bar").innerHTML = `
      <div style="min-width:0"><div style="font-weight:600">第 ${BR.ch + 1} 章 · ${c[0]}</div><div class="muted small">${isMain ? `第 ${BR.page + 1} / 4 页 · ${BR_PAGES[BR.page][1]}` : BR.gen === BR.ch ? "生成中…" : gened ? "已生成" : c[1] === "fail" ? "生成失败" : "还没生成"}</div></div>
      <div class="row" style="margin-left:auto;gap:2px">
        ${gened ? `<button class="ibtn" disabled style="opacity:.55;cursor:not-allowed">${ic("check", 15)}本章已生成</button>` : `<button class="ibtn pri" data-a="br-gen" ${BR.gen !== null ? "disabled" : ""}>${ic("sparkle", 15)}生成本章</button>`}
        <button class="ibtn" data-a="br-regen" ${isMain ? "" : 'disabled style="opacity:.45;cursor:not-allowed"'}>${ic("refresh", 15)}重新生成本页</button>
        <button class="ibtn ${BR.favs[BR.ch] ? "on" : ""}" data-a="br-fav">${ic("star", 15)}${BR.favs[BR.ch] ? "已收藏本章" : "收藏本章"}</button>
        <button class="ibtn" data-a="br-savesel">${ic("quote", 15)}保存划选</button>
      </div>`;
    const n = document.getElementById("br-ctxn");
    if (n) n.textContent = isMain ? BR_PAGES[BR.page][0] : `第 ${BR.ch + 1} 章 · ${c[0]}`;
  },

  chnav() {
    const p = BR_CH[BR.ch - 1], n = BR_CH[BR.ch + 1];
    return `<div class="br-chnav"><button data-a="br-prevch" ${p ? "" : "disabled"}><span class="k">${ic("back", 13)}上一章</span><b style="font-weight:600">${p ? p[0] : "已经是第一章"}</b></button><button data-a="br-nextch" ${n ? "" : "disabled"} style="align-items:flex-end;text-align:right"><span class="k">下一章${ic("chev", 13)}</span><b style="font-weight:600">${n ? n[0] : "已经是最后一章"}</b></button></div>`;
  },

  paper() {
    this.proto();
    const box = document.getElementById("br-paper");
    const pager = { set innerHTML(h) { document.getElementById("br-pager").innerHTML = (h ? `<div class="br-pnav">${h}</div>` : "") + PAGES["book-read"].chnav(); } };
    document.getElementById("br-scroll").scrollTop = 0;
    const c = BR_CH[BR.ch];
    if (BR.ch !== 2) {
      pager.innerHTML = "";
      if (BR.gen === BR.ch) {
        box.innerHTML = `<div class="br-pn">第 ${BR.ch + 1} 章</div><h2>第 ${BR.ch + 1} 章 · ${c[0]}</h2>
          <div class="row muted" style="font-family:var(--sans);font-size:14px;margin-bottom:22px;gap:10px"><span class="spin"></span><span id="br-genmsg">正在读取知识库里的相关页…</span></div>
          ${[92, 100, 76, 88, 60, 0, 100, 84].map((w) => (w ? `<div class="br-skel" style="width:${w}%"></div>` : '<div style="height:20px"></div>')).join("")}`;
        return;
      }
      if (c[1] === "fail") {
        box.innerHTML = `<div class="br-empty">${ic("warn", 30)}<div style="font-size:18px;font-weight:600;color:var(--ink)">这一章没有生成成功</div><div class="muted" style="max-width:380px">生成到“特征多项式”一节时模型超时，已生成的部分没有保存。可以重试，或者先调整这一章的学习目标。</div><div class="row"><button class="btn" data-a="br-gen">${ic("refresh", 15)}重试生成本章</button><button class="btn ghost" data-a="go" data-p="books">去主线里调整</button></div></div>`;
        return;
      }
      if (c[1] === "todo") {
        box.innerHTML = `<div class="br-empty">${ic("book", 30)}<div style="font-size:18px;font-weight:600;color:var(--ink)">第 ${BR.ch + 1} 章「${c[0]}」还没生成</div><div class="muted" style="max-width:380px">主线里已经定好这一章的学习目标和内容类型。生成大约需要 1 分钟，离开这一页也会继续。</div><button class="btn" data-a="br-gen">${ic("sparkle", 15)}生成本章</button></div>`;
        return;
      }
      box.innerHTML = `<div class="br-pn">第 ${BR.ch + 1} 章</div><h2>第 ${BR.ch + 1} 章 · ${c[0]}</h2>
        <p>${BR.ch < 2 ? "这一章你已经读完。" : "这一章已经生成好了。"}原型里只展开了第 3 章「线性变换」的正文，其他章节的页面结构相同：讲解、插图、交互页面、随堂测验和闪卡。</p>
        <div class="row" style="font-family:var(--sans)"><button class="btn" data-a="br-ch" data-i="2">回到第 3 章</button></div>`;
      return;
    }
    pager.innerHTML = `<button class="btn sm ghost" data-a="br-prevpg" ${BR.page === 0 ? "disabled" : ""}>${ic("back", 14)}上一页</button><div class="br-dots">${BR_PAGES.map((p, j) => `<button class="${j === BR.page ? "on" : ""}" data-a="br-goto" data-p="${j}" aria-label="第 ${j + 1} 页"></button>`).join("")}</div><button class="btn sm ${BR.page === 3 ? "ghost" : ""}" data-a="br-nextpg">${BR.page === 3 ? "读完本章" : "下一页"}${ic("chev", 14)}</button>`;
    const pn = `<div class="br-pn">第 3 章 · ${BR.page + 1} / 4</div>`;
    if (BR.page === 0) {
      box.innerHTML = `${pn}<h2>3.1 什么是线性变换</h2>
        <p>上一章我们把矩阵当成一张数表来运算。这一章换个角度：<span class="br-saved" title="已保存的划选">把矩阵看成一台机器，它把平面上的每个向量搬到一个新位置</span>。只要这台机器“保持直线、保持原点”，它就是一个线性变换。</p>
        <div class="br-def"><b>定义</b>映射 <span class="math">T</span> 称为线性变换，如果对任意向量 <span class="math">u, v</span> 和数 <span class="math">c</span>，都有<br><span class="math">T</span>(<span class="math">u + v</span>) = <span class="math">T</span>(<span class="math">u</span>) + <span class="math">T</span>(<span class="math">v</span>)，<span class="math">T</span>(<span class="math">cu</span>) = <span class="math">cT</span>(<span class="math">u</span>)。</div>
        <p>好消息是，平面上的线性变换只需要记住两件事：基向量 <span class="math">i</span> = (1, 0) 去了哪里，<span class="math">j</span> = (0, 1) 去了哪里。把这两个新位置当成两列写下来，就是这个变换的矩阵。</p>
        <figure class="br-fig">${this.fig()}<figcaption>图 3-1　剪切变换 A = [ 1 1 ; 0 1 ] 把单位正方形变成平行四边形，面积不变</figcaption></figure>
        <p>图中 <span class="math">i</span> 没动，<span class="math">j</span> 被推到 (1, 1)。网格线仍然平行且等距，这正是“线性”的样子。下一页你可以自己拖动矩阵的四个数，看平面怎么变。</p>
        <div id="br-vid">${this.vid()}</div>`;
    } else if (BR.page === 1) {
      box.innerHTML = `${pn}<h2>3.2 拖一拖：矩阵的四个数</h2>
        <div class="br-inter">
          <div><div class="br-svgbox" id="br-svg"></div><div class="muted small" style="margin-top:6px">灰色是原来的网格，深色是变换后的网格；绿色、橙色箭头是 i、j 的新位置。</div></div>
          <div>
            ${["a", "b", "c", "d"].map((k, i) => `<div class="br-sl"><b>${k}</b><input type="range" min="-2" max="2" step="0.1" value="${BR.m[i]}" data-i="${i}" class="br-range" aria-label="${k}"><span id="br-v${i}">${BR.m[i].toFixed(1)}</span></div>`).join("")}
            <div class="br-mxbox"><span class="muted">A =</span><div class="br-mtx" id="br-mtx"></div><div style="margin-left:auto;text-align:right"><div class="muted small">det A</div><div id="br-det" style="font-size:20px;font-weight:600;font-variant-numeric:tabular-nums"></div></div></div>
            <div id="br-say" class="muted" style="min-height:44px"></div>
            <div class="muted small" style="margin:12px 0 6px">试试这些</div>
            <div class="opts">${[["剪切", "1,1,0,1"], ["逆时针转 90°", "0,-1,1,0"], ["关于 y 轴翻转", "-1,0,0,1"], ["压成一条线", "1,2,0.5,1"], ["恢复单位阵", "1,0,0,1"]].map((p) => `<button class="opt" data-a="br-preset" data-v="${p[1]}">${p[0]}</button>`).join("")}</div>
          </div>
        </div>`;
      this.drawSvg();
    } else if (BR.page === 2) {
      box.innerHTML = `${pn}<h2>3.3 随堂测验</h2><p style="font-family:var(--sans);font-size:14px;color:var(--sub)">答完点“检查答案”。答错的题会自动进入练习的错题，按遗忘曲线安排复习。</p>
        ${BR_QUIZ.map((q, i) => this.quiz(q, i)).join("")}`;
    } else {
      const [f, b] = BR_CARDS[BR.card];
      box.innerHTML = `${pn}<h2>3.4 闪卡</h2><p style="font-family:var(--sans);font-size:14px;color:var(--sub)">点卡片翻面。记住了的卡会排进复习，没记住的本轮再出一次。</p>
        <div class="row" style="font-family:var(--sans);justify-content:space-between;margin-bottom:4px"><span class="muted small">第 ${BR.card + 1} / ${BR_CARDS.length} 张</span><span class="muted small">记住了 ${BR.cardDone.length} 张</span></div>
        <div class="br-fc ${BR.flip ? "flip" : ""}" data-a="br-flip"><div class="in"><div class="fa"><div class="muted small" style="font-family:var(--sans);margin-bottom:10px">问题</div><div class="t">${f}</div><div class="muted small" style="font-family:var(--sans);margin-top:14px">点击显示答案</div></div><div class="fa fb"><div class="small" style="font-family:var(--sans);margin-bottom:10px;color:var(--ok)">答案</div><div class="t">${b}</div></div></div></div>
        <div class="row" style="justify-content:center;font-family:var(--sans)"><button class="btn ghost" data-a="br-card" data-v="0" ${BR.flip ? "" : "disabled"}>再练</button><button class="btn" data-a="br-card" data-v="1" ${BR.flip ? "" : "disabled"}>记住了</button></div>`;
    }
  },

  proto() {
    let el = document.getElementById("br-proto");
    if (!el) { el = document.createElement("div"); el.id = "br-proto"; el.className = "br-proto"; document.getElementById("pg-book-read")?.appendChild(el); }
    el.style.display = BR.ch === 2 && BR.page === 0 ? "" : "none";
    el.innerHTML = `原型开关 · 动画讲解<span style="width:6px"></span>${[["a", "A 播放器 + 要点"], ["b", "B 播放器 + 讲稿"], ["c", "C 收起成一行"]].map((x) => `<button class="${x[0] === BR.vid ? "on" : ""}" data-a="br-vid" data-k="${x[0]}">${x[1]}</button>`).join("")}`;
  },

  scene(small) {
    // 动画的当前一帧：j 随时间被推出去，正方形变成平行四边形
    const k = Math.min(1, Math.max(0, (BR.vt - 18) / 28));
    const S = small ? 18 : 64, ox = small ? 42 : 240, oy = small ? 50 : 168;
    const P = (x, y) => `${ox + (x + k * y) * S},${oy - y * S}`;
    return `<svg class="sc" viewBox="0 0 ${small ? 120 : 560} ${small ? 68 : 315}" preserveAspectRatio="xMidYMid meet">
      <polygon points="${P(0, 0)} ${P(1, 0)} ${P(1, 1)} ${P(0, 1)}" fill="var(--okbg)" stroke="var(--ok)" stroke-width="${small ? 1.2 : 2}"/>
      <line x1="${ox}" y1="${oy}" x2="${ox + S}" y2="${oy}" stroke="var(--ok)" stroke-width="${small ? 1.6 : 3}"/>
      <line x1="${ox}" y1="${oy}" x2="${ox + k * S}" y2="${oy - S}" stroke="var(--warn)" stroke-width="${small ? 1.6 : 3}"/></svg>`;
  },

  player() {
    const t = Math.floor(BR.vt), mm = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
    const seg = [...BR_VSEG].reverse().find((x) => BR.vt >= x[0]);
    return `<div class="br-vbox" data-a="br-play" role="button" aria-label="${BR.playing ? "暂停" : "播放"}讲解动画">${this.scene(false)}
      ${BR.playing ? "" : `<span class="br-vplay">${ic("play", 22)}</span>`}
      ${BR.vt > 0 ? `<span class="br-vsay">${seg[1]}</span>` : ""}
      <span class="br-vtime">${mm(t)} / ${mm(BR_VID.len)}</span><span class="br-vbar"><i style="width:${(BR.vt / BR_VID.len) * 100}%"></i></span></div>`;
  },

  points(title) {
    const cur = [...BR_VSEG].reverse().find((x) => BR.vt >= x[0]);
    return `<div class="br-vpts">${title ? `<div class="muted small" style="margin:0 0 2px 8px">${title}</div>` : ""}${BR_VSEG.map((x) => `<button class="${BR.vt > 0 && x === cur ? "on" : ""}" data-a="br-seek" data-t="${x[0]}"><span class="t">${Math.floor(x[0] / 60)}:${String(x[0] % 60).padStart(2, "0")}</span><span>${x[1]}</span></button>`).join("")}</div>`;
  },

  vid() {
    if (BR.vid === "b") {
      return `<div class="br-vid"><div class="br-vtwo"><div>${this.player()}<div class="cap" style="text-align:left">${BR_VID.title}</div></div>${this.points("讲稿 · 点一句跳到那里")}</div></div>`;
    }
    if (BR.vid === "c" && !BR.vopen) {
      return `<div class="br-vid"><div class="br-vrow"><span class="th">${this.scene(true)}</span><div style="flex:1;min-width:0"><div style="font-weight:600;font-size:14px">${BR_VID.title.replace("动画 3-1　", "")}</div><div class="muted small">讲解动画 · 1:24 · 带旁白</div></div><button class="btn sm" data-a="br-vopen">${ic("play", 14)}播放讲解</button></div></div>`;
    }
    return `<div class="br-vid">${this.player()}<div class="cap">${BR_VID.title}</div>${BR.vid === "a" ? this.points("要点 · 点一下跳到那里") : ""}</div>`;
  },

  vidRedraw() {
    const box = document.getElementById("br-vid");
    if (box) box.innerHTML = this.vid();
  },

  quiz(q, i) {
    const r = BR.quiz[i];
    return `<div class="br-q" id="br-q${i}"><div class="qt">${i + 1}. ${q.q}</div>
      <div class="opts">${q.o.map((o, j) => `<button class="opt ${r ? (j === q.a ? "right" : j === r.pick ? "wrong" : "") : r === undefined && BR["pick" + i] === j ? "on" : ""}" ${r ? "disabled" : `data-a="br-pick" data-q="${i}" data-j="${j}"`}>${String.fromCharCode(65 + j)}. ${o}</button>`).join("")}</div>
      ${r ? `<div class="why rise"><span class="tag ${r.ok ? "ok" : "bad"}">${r.ok ? "答对了" : "还差一点"}</span> ${q.why}${r.ok ? "" : '<div class="muted small" style="margin-top:6px">这道题已加入练习的错题。</div>'}</div>` : `<div class="row" style="margin-top:12px"><button class="btn sm ${BR["pick" + i] === undefined ? "dis" : ""}" data-a="br-check" data-q="${i}">检查答案</button><button class="ibtn" data-a="br-askq" data-q="${i}">${ic("chat", 14)}问导师</button></div>`}</div>`;
  },

  fig() {
    const S = 34, O = [60, 150];
    const P = (x, y) => `${O[0] + x * S},${O[1] - y * S}`;
    const grid = (dx) => { let g = ""; for (let k = -1; k <= 3; k++) { g += `<line x1="${O[0] + dx + k * S}" y1="${O[1] + S}" x2="${O[0] + dx + k * S}" y2="${O[1] - 3 * S}" />`; g += `<line x1="${O[0] + dx - S}" y1="${O[1] - k * S}" x2="${O[0] + dx + 3 * S}" y2="${O[1] - k * S}" />`; } return g; };
    const Q = (x, y) => `${O[0] + 270 + (x + y) * S},${O[1] - y * S}`;
    let sh = "";
    for (let k = -1; k <= 3; k++) { sh += `<line x1="${O[0] + 270 + (k - 1) * S}" y1="${O[1] + S}" x2="${O[0] + 270 + (k + 3) * S}" y2="${O[1] - 3 * S}" />`; sh += `<line x1="${O[0] + 270 - S + k * S}" y1="${O[1] - k * S}" x2="${O[0] + 270 + 3 * S + k * S}" y2="${O[1] - k * S}" />`; }
    return `<svg width="560" height="210" viewBox="0 0 560 210" font-family="Times New Roman, serif" font-size="15">
      <defs><marker id="brah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><clipPath id="brc1"><rect x="20" y="30" width="190" height="170"/></clipPath><clipPath id="brc2"><rect x="290" y="30" width="250" height="170"/></clipPath></defs>
      <g clip-path="url(#brc1)" stroke="var(--disabled)" stroke-width="1">${grid(0)}</g>
      <polygon points="${P(0, 0)} ${P(1, 0)} ${P(1, 1)} ${P(0, 1)}" fill="var(--okbg)" stroke="var(--ok)" stroke-width="1.5"/>
      <line x1="${O[0]}" y1="${O[1]}" x2="${O[0] + S}" y2="${O[1]}" stroke="var(--ok)" stroke-width="2.5" marker-end="url(#brah)"/>
      <line x1="${O[0]}" y1="${O[1]}" x2="${O[0]}" y2="${O[1] - S}" stroke="var(--warn)" stroke-width="2.5" marker-end="url(#brah)"/>
      <text x="${O[0] + S + 4}" y="${O[1] + 16}" fill="var(--ok)" font-style="italic">i</text><text x="${O[0] - 14}" y="${O[1] - S}" fill="var(--warnt)" font-style="italic">j</text>
      <path d="M232 110 C 252 100, 262 100, 276 110" stroke="var(--sub)" stroke-width="1.5" fill="none" marker-end="url(#brah)"/><text x="244" y="94" fill="var(--sub)" font-family="PingFang SC, sans-serif" font-size="12">A</text>
      <g clip-path="url(#brc2)" stroke="var(--disabled)" stroke-width="1">${sh}</g>
      <polygon points="${Q(0, 0)} ${Q(1, 0)} ${Q(1, 1)} ${Q(0, 1)}" fill="var(--okbg)" stroke="var(--ok)" stroke-width="1.5"/>
      <line x1="${O[0] + 270}" y1="${O[1]}" x2="${O[0] + 270 + S}" y2="${O[1]}" stroke="var(--ok)" stroke-width="2.5" marker-end="url(#brah)"/>
      <line x1="${O[0] + 270}" y1="${O[1]}" x2="${O[0] + 270 + S}" y2="${O[1] - S}" stroke="var(--warn)" stroke-width="2.5" marker-end="url(#brah)"/>
      <text x="${O[0] + 270 + S + 2}" y="${O[1] + 16}" fill="var(--ok)" font-style="italic">Ai</text><text x="${O[0] + 270 + S + 6}" y="${O[1] - S - 4}" fill="var(--warnt)" font-style="italic">Aj = (1, 1)</text>
    </svg>`;
  },

  drawSvg() {
    const [a, b, c, d] = BR.m;
    const S = 32, C = 160;
    const T = (x, y) => [C + (a * x + b * y) * S, C - (c * x + d * y) * S];
    const L = (p, q, st, w) => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${st}" stroke-width="${w}"/>`;
    let g0 = "", g1 = "";
    for (let k = -5; k <= 5; k++) {
      g0 += L([C + k * S, 0], [C + k * S, 320], k ? "var(--line2)" : "var(--line)", 1) + L([0, C - k * S], [320, C - k * S], k ? "var(--line2)" : "var(--line)", 1);
      g1 += L(T(k, -6), T(k, 6), k ? "var(--strong)" : "var(--sub)", k ? 1 : 1.4) + L(T(-6, k), T(6, k), k ? "var(--strong)" : "var(--sub)", k ? 1 : 1.4);
    }
    const sq = [T(0, 0), T(1, 0), T(1, 1), T(0, 1)].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
    const o = T(0, 0), ei = T(1, 0), ej = T(0, 1);
    document.getElementById("br-svg").innerHTML = `<svg width="320" height="320" viewBox="0 0 320 320"><defs><marker id="brah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
      ${g0}${g1}<polygon points="${sq}" fill="rgba(63,122,87,.16)" stroke="var(--ok)" stroke-width="1.5"/>
      <line x1="${o[0]}" y1="${o[1]}" x2="${ei[0]}" y2="${ei[1]}" stroke="var(--ok)" stroke-width="3" marker-end="url(#brah2)"/>
      <line x1="${o[0]}" y1="${o[1]}" x2="${ej[0]}" y2="${ej[1]}" stroke="var(--warn)" stroke-width="3" marker-end="url(#brah2)"/></svg>`;
    const det = a * d - b * c;
    BR.m.forEach((v, i) => { const e = document.getElementById("br-v" + i); if (e) e.textContent = v.toFixed(1); });
    document.getElementById("br-mtx").innerHTML = [a, b, c, d].map((v) => `<span>${v.toFixed(1)}</span>`).join("");
    document.getElementById("br-det").textContent = det.toFixed(2);
    document.getElementById("br-say").innerHTML = Math.abs(det) < 0.05 ? `<span style="color:var(--bad)">det A = 0：两列共线，平面被压成一条直线，这个变换不可逆。</span>` : det < 0 ? `面积放大 ${Math.abs(det).toFixed(2)} 倍，而且<b style="font-weight:600">翻转了方向</b>（i 到 j 从逆时针变成顺时针）。` : `面积放大 ${det.toFixed(2)} 倍，方向不变。`;
    if (!BR_DONE[1]) { BR_DONE[1] = true; this.toc(); }
  },
};

function brReply(q) {
  const msgs = document.getElementById("br-msgs");
  const page = BR.ch === 2 ? BR_PAGES[BR.page][0].split(" ")[0] : `第 ${BR.ch + 1} 章`;
  msgs.insertAdjacentHTML("beforeend", `<div class="m-me rise">${q}</div><div class="m-bot rise" id="br-pend">${av("reader", 28)}<div class="bd"><div class="who">本页导师</div><div class="row muted small" style="gap:8px"><span class="spin"></span>正在读这一页…</div></div></div>`);
  msgs.scrollTop = msgs.scrollHeight;
  setTimeout(() => {
    const ans = BR.ch !== 2 ? "这一章的正文在原型里没有展开。实际使用时，我只根据这一章生成的内容和它引用的知识库回答。"
      : BR.page === 1 ? `拖动 b 的时候，只有 j 的新位置在横向移动，i 不动，所以网格被“推斜”了，这就是剪切。det A = ad − bc 一直等于 1，面积不变 <a class="pg" data-a="br-goto" data-p="1">${page}</a>。`
      : BR.page === 2 ? `先别急着看答案：把矩阵的两列分别画出来，看 i 和 j 各去了哪里，再判断整体做了什么 <a class="pg" data-a="br-goto" data-p="0">3.1</a>。`
      : `“保持直线、保持原点”是线性变换最直观的样子。平移虽然保持直线，但会移动原点，所以不是线性变换 <a class="pg" data-a="br-goto" data-p="0">${page}</a>。`;
    const p = document.getElementById("br-pend");
    p.removeAttribute("id");
    p.querySelector(".bd").innerHTML = `<div class="who">本页导师</div><div class="rd-ans"><p>${ans}</p></div><div class="mact"><button class="ibtn" data-a="toast" data-m="已存到笔记">${ic("note", 14)}存到笔记</button><button class="ibtn" data-a="toast" data-m="已收藏这段回答">${ic("star", 14)}收藏</button></div>`;
    msgs.scrollTop = msgs.scrollHeight;
  }, 1100);
}

function brPop() { const p = document.getElementById("br-pop"); if (p) p.remove(); }

Object.assign(HANDLERS, {
  "br-vid": (b) => { BR.vid = b.dataset.k; BR.vopen = false; BR.playing = false; BR.vt = 0; PAGES["book-read"].proto(); PAGES["book-read"].vidRedraw(); },
  "br-vopen": () => { BR.vopen = true; BR.playing = true; brVidRun(); PAGES["book-read"].vidRedraw(); },
  "br-play": () => { BR.playing = !BR.playing; if (BR.vt >= BR_VID.len) BR.vt = 0; brVidRun(); PAGES["book-read"].vidRedraw(); },
  "br-seek": (b) => { BR.vt = +b.dataset.t; BR.playing = true; brVidRun(); PAGES["book-read"].vidRedraw(); },
  "br-ch": (b) => { BR.ch = +b.dataset.i; BR.page = 0; brPop(); PAGES["book-read"].all(); },
  "br-goto": (b) => { BR.ch = 2; BR.page = +b.dataset.p; BR_DONE[0] = true; brPop(); PAGES["book-read"].all(); },
  "br-prevpg": () => { if (BR.page > 0) { BR.page -= 1; PAGES["book-read"].all(); } },
  "br-nextpg": () => {
    if (BR.page < 3) { BR.page += 1; PAGES["book-read"].all(); return; }
    BR_DONE[3] = true;
    PAGES["book-read"].toc();
    toast("第 3 章读完了，下一章：行列式的几何意义");
  },
  "br-prevch": () => { if (BR.ch > 0) { BR.ch -= 1; BR.page = 0; PAGES["book-read"].all(); } },
  "br-nextch": () => { if (BR.ch < BR_CH.length - 1) { BR.ch += 1; BR.page = 0; PAGES["book-read"].all(); } },
  "br-fav": () => { BR.favs[BR.ch] = !BR.favs[BR.ch]; PAGES["book-read"].bar(); toast(BR.favs[BR.ch] ? "已收藏本章，可在收藏夹里找到" : "已取消收藏"); },
  "br-regen": () => confirmBox("重新生成本页？", `「${BR_PAGES[BR.page][0]}」的内容会被替换。你在这一页的划选和随堂题作答记录会保留。`, "重新生成", () => {
    const box = document.getElementById("br-paper");
    box.innerHTML = `<div class="br-pn">第 3 章 · ${BR.page + 1} / 4</div><h2>${BR_PAGES[BR.page][0]}</h2><div class="row muted" style="font-family:var(--sans);font-size:14px;margin-bottom:22px;gap:10px"><span class="spin"></span>正在重新生成本页…</div>${[96, 100, 82, 0, 100, 70].map((w) => (w ? `<div class="br-skel" style="width:${w}%"></div>` : '<div style="height:20px"></div>')).join("")}`;
    setTimeout(() => { PAGES["book-read"].paper(); toast("本页已重新生成"); }, 1600);
  }, false),
  "br-gen": () => {
    const i = BR.ch;
    BR.gen = i;
    PAGES["book-read"].all();
    const steps = ["正在读取知识库里的相关页…", "正在写讲解和插图说明…", "正在出随堂测验和闪卡…"];
    steps.forEach((t, k) => setTimeout(() => { const m = document.getElementById("br-genmsg"); if (m) m.textContent = t; }, k * 900));
    setTimeout(() => {
      BR.gen = null;
      BR_CH[i][1] = "ok";
      PAGES["book-read"].all();
      toast(`第 ${i + 1} 章「${BR_CH[i][0]}」已生成`);
    }, 2900);
  },
  "br-savesel": () => {
    const sel = window.getSelection();
    const txt = sel ? sel.toString().trim() : "";
    const paper = document.getElementById("br-paper");
    if (!txt || !paper.contains(sel.anchorNode)) { toast("先在书页上划选一段文字", false); return; }
    try { const r = sel.getRangeAt(0); const m = document.createElement("span"); m.className = "br-saved"; r.surroundContents(m); } catch (e) { /* 跨段落的划选只存文字 */ }
    sel.removeAllRanges();
    brPop();
    toast(`已保存划选到收藏夹：“${txt.length > 16 ? txt.slice(0, 16) + "…" : txt}”`);
  },
  "br-asksel": () => {
    const txt = window.getSelection().toString().trim();
    brPop();
    if (!txt) return;
    brReply(`<div class="ch-quote">${ic("quote", 13)}<span>${txt.length > 26 ? txt.slice(0, 26) + "…" : txt}</span></div>这段是什么意思？`);
    window.getSelection().removeAllRanges();
  },
  "br-send": () => {
    const t = document.getElementById("br-in");
    const v = t.value.trim();
    if (!v) { toast("先输入问题", false); return; }
    t.value = "";
    brReply(v);
  },
  "br-clear": () => confirmBox("清空本页对话？", "只清空右侧这段对话，已经存到笔记和收藏的内容不受影响。", "清空", () => { document.getElementById("br-msgs").innerHTML = '<div class="muted" style="text-align:center;margin-top:40px">问问这一页讲的内容，回答会标出出自哪一页。</div>'; }),
  "br-preset": (b) => {
    BR.m = b.dataset.v.split(",").map(Number);
    document.querySelectorAll(".br-range").forEach((r, i) => { r.value = BR.m[i]; });
    PAGES["book-read"].drawSvg();
  },
  "br-pick": (b) => {
    const q = +b.dataset.q;
    BR["pick" + q] = +b.dataset.j;
    document.getElementById("br-q" + q).outerHTML = PAGES["book-read"].quiz(BR_QUIZ[q], q);
  },
  "br-check": (b) => {
    const q = +b.dataset.q;
    const pick = BR["pick" + q];
    if (pick === undefined) { toast("先选一个答案", false); return; }
    const ok = pick === BR_QUIZ[q].a;
    BR.quiz[q] = { pick, ok };
    document.getElementById("br-q" + q).outerHTML = PAGES["book-read"].quiz(BR_QUIZ[q], q);
    if (Object.keys(BR.quiz).length === 2) BR_DONE[2] = true;
    PAGES["book-read"].toc();
    toast(ok ? "答对了" : "已加入练习的错题", ok);
  },
  "br-askq": (b) => brReply(`第 ${+b.dataset.q + 1} 题我不太会，能给点提示吗？`),
  "br-flip": () => { BR.flip = !BR.flip; document.querySelector(".br-fc").classList.toggle("flip", BR.flip); document.querySelectorAll('[data-a="br-card"]').forEach((x) => { x.disabled = !BR.flip; }); },
  "br-card": (b) => {
    if (b.dataset.v === "1" && !BR.cardDone.includes(BR.card)) BR.cardDone.push(BR.card);
    if (BR.cardDone.length === BR_CARDS.length) {
      BR_DONE[3] = true;
      PAGES["book-read"].toc();
      toast("3 张闪卡都记住了，已排进复习");
      BR.card = 0; BR.flip = false; BR.cardDone = [];
      PAGES["book-read"].paper();
      return;
    }
    if (b.dataset.v === "0") toast("这张本轮再出一次");
    BR.card = (BR.card + 1) % BR_CARDS.length;
    BR.flip = false;
    PAGES["book-read"].paper();
  },
});

document.addEventListener("input", (e) => {
  if (e.target.classList.contains("br-range")) { BR.m[+e.target.dataset.i] = +e.target.value; PAGES["book-read"].drawSvg(); }
});
document.addEventListener("keydown", (e) => {
  if (e.target.id === "br-in" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); HANDLERS["br-send"](); }
});
/* 在书页上划选文字 → 浮出“保存划选 / 问这段” */
document.addEventListener("mouseup", (e) => {
  if (e.target.closest && e.target.closest(".br-pop")) return;
  setTimeout(() => {
    brPop();
    const paper = document.getElementById("br-paper");
    const sel = window.getSelection();
    if (!paper || !sel || sel.isCollapsed || !paper.contains(sel.anchorNode)) return;
    if (!sel.toString().trim()) return;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    const pr = paper.getBoundingClientRect();
    paper.insertAdjacentHTML("beforeend", `<div class="br-pop" id="br-pop" style="left:${r.left - pr.left + r.width / 2}px;top:${r.top - pr.top - 8}px"><button data-a="br-savesel">${ic("quote", 14)}保存划选</button><button data-a="br-asksel">${ic("chat", 14)}问这段</button></div>`);
  }, 0);
});
document.addEventListener("mousedown", (e) => { if (e.target.closest && e.target.closest(".br-pop")) e.preventDefault(); });

/* 模拟播放：每 0.5 秒前进 0.5 秒（原型里压成 4 倍速，方便看到要点切换） */
let brVidTimer = null;
function brVidRun() {
  if (brVidTimer) return;
  brVidTimer = setInterval(() => {
    if (!BR.playing || !document.getElementById("br-vid")) { clearInterval(brVidTimer); brVidTimer = null; return; }
    BR.vt = Math.min(BR_VID.len, BR.vt + 2);
    if (BR.vt >= BR_VID.len) BR.playing = false;
    PAGES["book-read"].vidRedraw();
  }, 500);
}
