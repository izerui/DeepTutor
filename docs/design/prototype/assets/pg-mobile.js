"use strict";
/* ===== 8 手机端：主页、聊天里的随堂检测、练习复习 ===== */
PAGES.mobile = {
  render(el) {
    const sbar = `<div class="sbar"><span>9:41</span><span class="notch"></span><span class="mo-sig"><i></i><i></i><i></i><b></b></span></div>`;
    const tbar = (on) => `<div class="tbar">${[["home", "home", "主页"], ["chat", "chat", "聊天"], ["learn", "target", "学习"], ["practice", "check", "练习"], ["me", "user", "我的"]].map((t) => `<button class="${t[0] === on ? "on" : ""}" data-a="toast" data-m="原型：切到${t[2]}">${ic(t[1], 20)}${t[2]}</button>`).join("")}</div>`;
    el.innerHTML = `<div class="pbody" style="background:var(--hover)"><div class="phones">
      <div><div class="mcap">主页：今天该做的，一眼看完</div><div class="phone"><div class="scr">${sbar}
        <div class="mb" style="padding-top:6px">
          <div class="row" style="justify-content:space-between"><div class="avrow">${["tutor", "solve", "guide", "quiz"].map((k) => av(k, 34)).join("")}</div><span class="face mo-face">诺</span></div>
          <h2 class="mo-h">今天想学会什么？</h2>
          <div class="mo-ask"><span class="muted">问一道题…</span><button class="sendbtn" style="width:36px;height:36px" data-a="toast" data-m="原型：发送">${ic("up", 16)}</button></div>
          <div class="row" style="justify-content:space-between;margin:20px 0 8px"><b style="font-size:17px">今天该做的</b><span class="muted small">5 件</span></div>
          ${TODAY.slice(0, 4).map((t) => `<div class="mo-it">${av(t.k, 36)}<div style="flex:1;min-width:0"><div class="mo-t">${t.t}</div><div class="small ${t.tone ? "mo-" + t.tone : "muted"}">${t.s} · ${t.min}</div></div>${ic("chev", 16)}</div>`).join("")}
        </div>${tbar("home")}</div></div></div>

      <div><div class="mcap">聊天：随堂检测直接在回答里做</div><div class="phone"><div class="scr">${sbar}
        <div class="mh">${ic("list", 20)}${av("calc", 30)}<div style="min-width:0"><div class="t" style="font-size:15px">隐函数求导</div><div class="muted small">高等数学 · 聊天</div></div></div>
        <div class="mb">
          <div class="m-me" style="margin-left:auto;width:fit-content;max-width:86%">e<sup>y</sup> 求导为什么多一个 y′？</div>
          <div class="row" style="gap:8px;margin:12px 0 6px">${av("tutor", 24)}<span class="muted small">导师</span></div>
          <div style="line-height:1.7;font-size:15px">因为 y 是 x 的函数，对 e<sup>y</sup> 求导要乘内层的导数 y′ <a class="pg">p.98</a>。所以 y′ = −y / (x + e<sup>y</sup>)。</div>
          <div class="askc" style="margin-top:12px"><div class="row" style="gap:6px"><span class="tag ok">随堂检测</span></div>
            <div class="q" style="font-size:15px">x<sup>2</sup> + y<sup>2</sup> = 1 在 (0, 1) 处的 y′ 是？</div>
            <div class="mo-opts">${["−1", "0", "1", "不存在"].map((o, i) => `<button class="opt ${i === 1 ? "on" : ""}">${String.fromCharCode(65 + i)}. ${o}</button>`).join("")}</div>
            <button class="btn" style="width:100%;margin-top:10px">提交</button></div>
        </div>
        <div style="padding:8px 14px 14px"><div class="mo-ask" style="height:46px"><span class="muted">接着问…</span><button class="sendbtn" style="width:32px;height:32px">${ic("up", 15)}</button></div></div></div></div></div>

      <div><div class="mcap">练习：答完马上看错因和下次复习</div><div class="phone"><div class="scr">${sbar}
        <div class="mh">${ic("back", 20)}<div class="t">今日复习</div><span class="muted small" style="margin-left:auto">1 / 3</span></div>
        <div class="mb">
          <div class="prog" style="width:100%;margin-bottom:18px"><i style="width:33%"></i></div>
          <span class="tag warn">到期复习 · 两个重要极限</span>
          <div class="mo-q">lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup></div>
          <div class="mo-opts col">${["1", "e", "e<sup>2</sup>", "2"].map((o, i) => `<button class="opt pr-opt ${i === 2 ? "right" : i === 1 ? "wrong" : ""}" style="min-height:48px;font-size:18px"><span class="pr-l">${String.fromCharCode(65 + i)}</span><span>${o}</span></button>`).join("")}</div>
          <div class="hm-why" style="margin-top:14px;font-size:14px">${ic("flag", 15)}<span>错因：指数是 1/x 不是 1/(2x)，少了平方。和 11 月 20 日同一类错。</span></div>
          <div class="row" style="gap:8px;margin-top:14px"><button class="btn" style="flex:1">本轮再练一次</button><button class="btn ghost" style="flex:1">稍后再练</button></div>
          <div class="muted small" style="text-align:center;margin-top:10px">下次复习：明天</div>
        </div>${tbar("practice")}</div></div></div>
    </div></div>`;
  },
};
