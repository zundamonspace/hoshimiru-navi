// ほしみるナビ：静的サイトを dist/ に書き出す
// 使い方: node scripts/build.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SRC = path.join(ROOT, "site");
const OUT = path.join(ROOT, "dist");
const core = require(path.join(SRC, "assets", "core.js"));
import G1 from "./guides1.mjs";
import G2 from "./guides2.mjs";
import G3 from "./guides3.mjs";
import { SEIZA_EXTRA, EVENT_EXTRA, EVENT_YEAR_EXTRA } from "./extra.mjs";
const GUIDES = [...G1, ...G2, ...G3];
const GUIDE_DATE = "2026年10月26日";
const { PLACES, CONS, FIG, FAMOUS, MYTH, SITE, REGIONS, esc } = core;

const readJSON = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const WEATHER = readJSON(path.join(SRC, "data", "weather.json"));
const BUILD_TIME = new Date();
const [Y] = core.jstNow();
const TOKYO = 12;

// ---------- 共通パーツ ----------
const ASSET_V = Date.now().toString(36);
function head({ title, desc, url, noindex = false, jsonld = [] }) {
  const ads = SITE.adsenseClient
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITE.adsenseClient}" crossorigin="anonymous"></script>`
    : "";
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE.url}${url}">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE.url}${url}">
<meta property="og:image" content="${SITE.url}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b1424">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Antique+B1&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/assets/style.css?v=${ASSET_V}">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
${ads}
</head>
<body>
<canvas id="bg" aria-hidden="true"></canvas>
<div class="wrap">`;
}

function topbar() {
  return `  <header class="top">
    <a class="brand" href="/">${SITE.name}</a>
    <div class="search">
      <span class="now" id="topday"></span>
      <div class="combo"><input type="search" id="loc" placeholder="都道府県・市で検索" autocomplete="off" aria-label="場所を検索" role="combobox" aria-expanded="false" aria-controls="locpop"><div class="pop" id="locpop" role="listbox" hidden></div></div>
    </div>
  </header>`;
}

function crumbs(items) {
  return `<nav class="crumbs" aria-label="パンくずリスト"><a href="/">トップ</a>${items.map(([t, u]) => u ? ` › <a href="${u}">${esc(t)}</a>` : ` › <span>${esc(t)}</span>`).join("")}</nav>`;
}
function crumbsLD(items) {
  const list = [["トップ", "/"], ...items];
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map(([t, u], i) => ({ "@type": "ListItem", position: i + 1, name: t, ...(u ? { item: SITE.url + u } : {}) })) };
}

function footer() {
  const regions = REGIONS.map(([s], k) => {
    const e = k + 1 < REGIONS.length ? REGIONS[k + 1][0] : PLACES.length;
    return `<div><b>${REGIONS[k][1]}</b><p>${PLACES.slice(s, e).map(p => `<a href="/pref/${p.slug}/">${p.p}</a>`).join("")}</p></div>`;
  }).join("");
  const seasons = ["春の星座", "夏の星座", "秋の星座", "冬の星座", "一年中見える星座"].map(s =>
    `<div><b>${s}</b><p>${CONS.filter(C => !C.mw && C.season === s && C.lv <= 2).map(C => `<a href="/seiza/${C.slug}/">${C.short}</a>`).join("")}</p></div>`).join("");
  return `  <footer class="foot">
    <section class="links"><h2>都道府県の星空</h2><div class="linkgrid">${regions}</div></section>
    <section class="links"><h2>主な星座</h2><div class="linkgrid">${seasons}</div><p><a href="/seiza/">88星座の一覧を見る →</a>　<a href="/event/">流星群カレンダー →</a>　<a href="/guide/">星空観察ガイド →</a>　<a href="/gift/">宇宙好きの子へのプレゼント →</a></p></section>
    <nav class="footnav"><a href="/about/">運営者情報</a><a href="/privacy/">プライバシーポリシー</a><a href="/contact/">お問い合わせ</a></nav>
    <p class="fine">※当サイトはアフィリエイト広告を利用しています。<br>雲の予報：<a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a>（CC BY 4.0）のデータをもとに加工。日の入り・薄明・月・星座の位置は当サイトで計算しています。予報は外れることがあります。<br>© ${Y} ${SITE.name}</p>
  </footer>`;
}

function tail(init) {
  return `</div>
<script>window.HM_INIT=${JSON.stringify(init || {})};window.HM_SHOP=${JSON.stringify(SHOP_QUICK)};</script>
<script src="/assets/core.js?v=${ASSET_V}"></script>
<script src="/assets/app.js?v=${ASSET_V}"></script>
</body>
</html>`;
}

// ---------- アプリ本体（サーバー側で今夜の答えを先に入れておく）----------
function answerHTML(pi, qTag = "div") {
  const P = PLACES[pi], S = core.summary(pi, 0, WEATHER);
  return `  <section class="answer" aria-live="polite">
    <${qTag} class="q" id="q">${core.dayLabel(0)}、${P.label}で星はいつ見える？</${qTag}>
    <p class="h1" id="headline">${S.head}</p>
    <div class="why" id="why">${S.why}</div>
  </section>`;
}

// もしもアフィリエイト経由の商品リンク（Amazonが承認されたらAmazonを優先）
function shopLink(q) {
  const m = SITE.moshimoAmazon, r = SITE.moshimoRakuten;
  const wrap = (id, url) => `https://af.moshimo.com/af/c/click?a_id=${id.a_id}&p_id=${id.p_id}&pc_id=${id.pc_id}&pl_id=${id.pl_id}&url=${encodeURIComponent(url)}`;
  return shopLinks(q)[0] || null;
}
function shopLinks(q) {
  const m = SITE.moshimoAmazon, r = SITE.moshimoRakuten, out = [];
  const wrap = (id, url) => `https://af.moshimo.com/af/c/click?a_id=${id.a_id}&p_id=${id.p_id}&pc_id=${id.pc_id}&pl_id=${id.pl_id}&url=${encodeURIComponent(url)}`;
  if (m) out.push({ href: wrap(m, `https://www.amazon.co.jp/s?k=${encodeURIComponent(q)}`), shop: "Amazon" });
  if (r) out.push({ href: wrap(r, `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/`), shop: "楽天" });
  return out;
}
const shopBtns = q => { const L = shopLinks(q); return L.length ? `<span class="shopbtns">${L.map((x, i) => `<a class="shopbtn${i ? " alt" : ""}" href="${x.href}" target="_blank" rel="sponsored nofollow noopener">${x.shop}</a>`).join("")}</span>` : ""; };
const shopNames = () => shopLinks("x").map(x => x.shop).join("・");
// 広告主と直接提携しているもしもアフィリエイトのリンク（公式サイトへ）
const MOSHIMO_DIRECT = {
  randoseru: { a_id: 5853964, p_id: 7345, pc_id: 21114, pl_id: 92318, label: "公式サイトで見る" },
  starname: { a_id: 5853915, p_id: 6997, pc_id: 20009, pl_id: 88402, label: "公式サイトで見る" }
};
const directBtn = k => { const m = MOSHIMO_DIRECT[k]; if (!m) return ""; const qs = `a_id=${m.a_id}&p_id=${m.p_id}&pc_id=${m.pc_id}&pl_id=${m.pl_id}`;
  return `<span class="shopbtns"><a class="shopbtn" href="https://af.moshimo.com/af/c/click?${qs}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="no-referrer-when-downgrade">${m.label}</a><img src="https://i.moshimo.com/af/i/impression?${qs}" width="1" height="1" alt="" loading="lazy" style="border:none;position:absolute"></span>`; };
// プレゼント用のイラスト（線画。商品写真の代わり）
const ICON = {
  light: '<path d="M14 40h20M18 40l2-9h8l2 9"/><path d="M16 31a8 8 0 0 1 16 0z"/><path d="M24 15v-5M15 18l-3-4M33 18l3-4M10 25H6M42 25h-4"/><circle cx="24" cy="23" r="1.2" class="f"/>',
  book: '<path d="M8 12c6-2 11-1 16 2v26c-5-3-10-4-16-2z"/><path d="M40 12c-6-2-11-1-16 2v26c5-3 10-4 16-2z"/><path d="M14 20l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.3 1.3.4-2.6-1.9-1.8 2.6-.4z" class="f"/><circle cx="32" cy="22" r="3"/>',
  sticker: '<path d="M24 7l4.6 9.6 10.4 1.4-7.6 7.3 1.9 10.4L24 30.8l-9.3 4.9 1.9-10.4L9 18l10.4-1.4z"/><circle cx="38" cy="38" r="1.4" class="f"/><circle cx="10" cy="38" r="1" class="f"/><circle cx="40" cy="8" r="1" class="f"/>',
  zukan: '<rect x="10" y="7" width="26" height="34" rx="2"/><path d="M14 7v34"/><circle cx="26" cy="22" r="6"/><path d="M17 25c4 1 14-3 17-8"/><path d="M20 34h11"/>',
  dome: '<path d="M8 36a16 16 0 0 1 32 0z"/><path d="M6 36h36M14 36v4M34 36v4"/><circle cx="18" cy="27" r="1.2" class="f"/><circle cx="25" cy="24" r="1.2" class="f"/><circle cx="31" cy="29" r="1.2" class="f"/><path d="M24 20V9M24 9l-3 3M24 9l3 3"/>',
  moon: '<circle cx="24" cy="21" r="13"/><circle cx="19" cy="17" r="3"/><circle cx="28" cy="25" r="2.2"/><circle cx="27" cy="14" r="1.4"/><path d="M24 34v6M16 41h16"/>',
  scope: '<path d="M9 21l25-10 3 7-25 10z"/><path d="M37 18l3-1-3-7-3 1"/><path d="M21 25l-6 16M23 25l6 16M22 26v15"/>',
  bino: '<circle cx="14" cy="31" r="7"/><circle cx="34" cy="31" r="7"/><path d="M9 26l3-12h6l2 13M39 26l-3-12h-6l-2 13M20 22h8"/>',
  disk: '<circle cx="24" cy="24" r="16"/><ellipse cx="24" cy="20" rx="10" ry="7"/><circle cx="21" cy="19" r="1.1" class="f"/><circle cx="27" cy="21" r="1.1" class="f"/><circle cx="24" cy="16" r="1.1" class="f"/><path d="M24 40v-4"/>',
  rock: '<path d="M10 30l4-13 11-6 11 5 3 12-8 9H16z"/><path d="M19 22l5 3 6-3M24 25v8"/><path d="M38 8l-4 4M42 14l-5 1M34 4l-1 5"/>',
  cam: '<rect x="12" y="6" width="14" height="22" rx="2.5"/><circle cx="19" cy="11" r="2"/><path d="M19 28v6M19 34l-8 8M19 34l8 8M19 34v8"/><path d="M33 12l1 2 2 .5-1.5 1.5.5 2-2-1-2 1 .5-2-1.5-1.5 2-.5z" class="f"/><circle cx="39" cy="22" r="1" class="f"/>',
  bag: '<path d="M12 18a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v20a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z"/><path d="M12 22h24"/><path d="M19 12V9a5 5 0 0 1 10 0v3"/><rect x="21" y="25" width="6" height="5" rx="1"/><circle cx="17" cy="34" r="1" class="f"/><circle cx="31" cy="34" r="1" class="f"/>',
  namestar: '<path d="M24 6l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9L24 24.1l-7 3.7 1.3-7.9-5.7-5.6 7.9-1.1z"/><rect x="10" y="32" width="28" height="10" rx="2"/><path d="M15 37h18"/>',
  lab: '<path d="M19 8h10M21 8v12L11 38a2 2 0 0 0 2 3h22a2 2 0 0 0 2-3L27 20V8"/><path d="M15 31h18"/><circle cx="21" cy="35" r="1.3" class="f"/><circle cx="27" cy="34" r="1" class="f"/>'
};
const icon = k => `<svg class="gi" viewBox="0 0 48 48" aria-hidden="true">${ICON[k] || ""}</svg>`;
// トップや各ページに出す「プレゼント選び」の案内カード
function giftCard() {
  return `  <section class="giftcard" aria-label="宇宙好きの子へのプレゼント">
    <a href="/gift/">
      <div class="gicons">${icon("light")}${icon("zukan")}${icon("scope")}</div>
      <div class="gtext"><span class="eb">クリスマス・誕生日に</span><h2>宇宙好きの子へのプレゼント選び</h2><p>3〜5歳から入学準備、小学生まで年齢別に、星や宇宙への「なんで？」を伸ばす道具をまとめました。大人も楽しめるものもあります。</p></div>
      <span class="gbtn">年齢別に見る →</span>
    </a>
  </section>
`;
}
// 読みもの一覧カード
function guideCards(list = GUIDES) {
  return `<ul class="cards guidecards">${list.map(g => `<li><a href="/guide/${g.slug}/"><b>${esc(g.h1)}</b><span>${esc(g.desc.slice(0, 60))}…</span></a></li>`).join("")}</ul>`;
}
// 流星群の前日・当日の案内に出す「持ち物チェック」
const SHOP_QUICK = [["レジャーシート", "レジャーシート 厚手 大判"], ["赤いライト", "赤色ライト 天体観測"], ["カイロ・ブランケット", "アウトドア ブランケット"]]
  .map(([n, q]) => { const L = shopLink(q); return L ? { n, href: L.href, shop: L.shop } : null; }).filter(Boolean);
function kitHTML() {
  const groups = [
    ["流星群に出かける前に", [
      ["レジャーシートか寝袋", "寝転んで空全体を見るのが一番", "レジャーシート 厚手 大判"],
      ["赤いライト", "白い光だと、目が暗さに慣れ直すのに15分以上かかる", "赤色ライト 天体観測"],
      ["カイロ・ブランケット", "夜は思った以上に冷える。2時間じっとしていると体が冷え切る", "アウトドア ブランケット"]]],
    ["星座をもっと楽しむなら", [
      ["星座早見盤", "空と見比べながら星座を探せる。1,000円前後から", "星座早見盤"],
      ["双眼鏡（7×50か8×42）", "すばるや天の川の星の粒が、肉眼とは別世界に見える", "双眼鏡 7x50 天体観測"]]]
  ];
  const any = !!shopLink("x");
  const li = ([a, b, q]) => { return `<li><div><b>${a}</b><span>${b}</span></div>${shopBtns(q)}</li>`; };
  return `<div class="kit">${any ? '<span class="lbl">PR（アフィリエイト広告を含みます）</span>' : ""}
        ${groups.map(([h, items]) => `<strong>${h}</strong><ul>${items.map(li).join("")}</ul>`).join("\n        ")}
        ${any ? `<span class="lbl">リンク先は${shopNames()}の検索結果です</span>` : ""}</div>`;
}

function targetPanel(staticCard = "") {
  return `  <section id="find">
    <h2>見たいものから探す</h2>
    <p class="sub">星座名を入れると、今夜いつどこを見ればいいか、一年でいつが見頃かが分かります。</p>
    <div class="panel target">
      <div class="combo" style="width:320px"><input type="search" id="tq" placeholder="例：オリオン座、さそり座、天の川" autocomplete="off" aria-label="星座を検索" role="combobox" aria-expanded="false" aria-controls="tpop"><div class="pop" id="tpop" role="listbox" hidden></div></div>
      <div class="quick" id="quick"></div>
      <div id="tcard"${staticCard ? ' data-static="1"' : ""}>${staticCard}</div>
    </div>
  </section>`;
}

function appHTML({ pi = TOKYO, targetFirst = false, staticCard = "", qTag = "div", noKit = false, afterAnswer = "", giftUp = false } = {}) {
  const target = targetPanel(staticCard);
  return `  <div class="days" id="days"></div>
  <div id="alert" hidden></div>
${answerHTML(pi, qTag)}
${afterAnswer}${targetFirst ? target : ""}
  <section>
    <h2>30分ごとの見え具合</h2>
    <p class="sub">棒をタップすると、その時刻の空が下の星図に出ます。</p>
    <div class="tl">
      <div class="bars" id="bars"></div>
      <div class="ticks" id="ticks"></div>
      <div class="rowlabel">雲（濃いほど多い）</div><div class="rows" id="r-cloud"></div>
      <div class="rowlabel">月明かり（明るいほど邪魔）</div><div class="rows" id="r-moon"></div>
    </div>
    <div class="legend"><span><i style="background:var(--good)"></i>よく見える</span><span><i style="background:var(--mid)"></i>まあまあ</span><span><i style="background:var(--bad)"></i>厳しい</span></div>
  </section>

  <section>
    <h2>この時間に見える星座</h2>
    <p class="sub">寝転んで空を見上げた向きの星図です（上が北、左が東）。星座名をタップすると詳しく出ます。</p>
    <div class="skywrap">
      <div class="dome">
        <canvas id="dome" width="760" height="760" aria-label="全天の星座の位置"></canvas>
        <div class="slider"><label for="slot" class="kv">時刻</label><input type="range" id="slot" min="0" max="25" step="1"><output id="slotout"></output></div>
      </div>
      <div style="min-width:0"><div class="vishead" id="vishead"></div><ul class="vis" id="vis" aria-label="今夜見やすい星座"></ul></div>
    </div>
  </section>
${targetFirst ? "" : target}
  <section>
    <h2>月と暗い夜のカレンダー</h2>
    <p class="sub">月明かりがあると、暗い星は見えなくなります。金色の線が付いた日は、星を見る人が多い夜9時から深夜1時まで月が沈んでいて、空が暗い夜です。</p>
    <div class="mooncal">
      <div class="moonside"><div class="moon"><canvas id="moonc" width="64" height="64" aria-hidden="true"></canvas><dl class="mstats" id="mooninfo"></dl></div><div class="darknext" id="darknext"></div></div>
      <div class="calwrap"><div class="cal" id="cal"></div></div>
    </div>
  </section>

  <section>
    <h2>これからの天体イベント</h2>
    <div class="evwrap">
      <ul class="ev" id="events"></ul>
      ${noKit ? "" : kitHTML()}
    </div>
  </section>

${giftUp ? "" : giftCard()}
  <section class="notify" aria-label="お知らせの受け取り方">
    <div><h2>見逃さないために</h2><p class="sub">無料。登録やアプリのインストールはいりません。</p></div>
    <div class="ways">
      <div><b>イベントをカレンダーに入れる</b><small>上の「これからの天体イベント」の「カレンダーに追加」から。前日にスマホのカレンダーが知らせてくれます。</small></div>
    </div>
  </section>`;
}


// 流星群ページの「見に行く準備」（防寒・双眼鏡・宿）。2026-12-02〜、ふたご座2026で試験
function eventPrep(e) {
  const m = SITE.moshimoTravel;
  const items = [
    ["カイロ・ブランケット", "12月中旬の夜は0℃近くまで下がる場所も。1時間じっと空を見ていると、体はかなり冷えます。", "アウトドア ブランケット"],
    ["厚手のレジャーシート・銀マット", "寝転んで空全体を見るのがいちばんのコツ。地面からの冷えを防ぐ厚手のものがおすすめです。", "銀マット 厚手 アウトドア"],
    ["赤いライト", "白い光を見ると、暗さに慣れた目が元に戻るまで時間がかかります。足元を照らすなら赤い光で。", "赤色ライト 天体観測"],
    ["双眼鏡（7×50か8×42）", "流れ星は視野の広い肉眼で見るのがいちばん。双眼鏡は、待っている間にすばるやオリオン大星雲を見るのに向いています。", "双眼鏡 7x50 天体観測"]
  ];
  const spots = PLACES.filter(P => STAY_TRIAL.has(P.slug)).map(P => { const spot = P.mw.replace(/（.*?）/g, ""), kw = STAY_KW[P.mw] || spot.split("・")[0]; return `<a class="chip" href="${travelURL(kw)}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="no-referrer-when-downgrade">${esc(kw)}（${P.p}）</a>`; }).join("");
  return `  <section class="intro prep">
    <h2>${e.n}を見に行く準備</h2>
    <p class="sub">PR（アフィリエイト広告を含みます）。リンク先は${shopNames()}の検索結果です。</p>
    <ul class="prepkit">${items.map(([a, b, q]) => `<li><div><b>${a}</b><span>${b}</span></div>${shopBtns(q)}</li>`).join("")}</ul>
    ${m ? `<h3>星のきれいな場所の近くに泊まる</h3>
    <p>極大の夜はいちばん多いのが真夜中なので、暗い場所の近くに泊まれば、帰りの運転を気にせず明け方までゆっくり見られます。全国の星空で知られた場所の近くの宿を、楽天トラベルで探せます。</p>
    <div class="chips">${spots}<a class="chip" href="${travelURL("星空")}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="no-referrer-when-downgrade">全国の「星空」の宿</a></div>
    <img src="https://i.moshimo.com/af/i/impression?a_id=${m.a_id}&p_id=${m.p_id}&pc_id=${m.pc_id}&pl_id=${m.pl_id}" width="1" height="1" alt="" loading="lazy" style="border:none;position:absolute">` : ""}
  </section>
`;
}

// ---------- 静的な星座カード（JSが動く前・検索エンジン向け）----------
function staticCard(C) {
  const P = PLACES[TOKYO], ms = core.monthsAlt(C, P), maxAlt = 90 - Math.abs(P.lat - C.de);
  const mcls = a => maxAlt < 20 ? (a > 0 && a >= maxAlt - 5 ? "on" : "") : (a >= 45 ? "on" : a >= 20 ? "ok" : "");
  return `<h3>${C.short}</h3><div class="kv">${C.star ? "目印：" + esc(C.star) + "・" : ""}${esc(C.note)}</div>
    ${core.figHTML(C)}
    <div><div class="fact" style="margin-bottom:6px"><span class="l">一年の見頃（東京で毎月15日の夜9時に見える高さ）</span></div><div class="months">${ms.map((a, m) => `<span class="${mcls(a)}">${m + 1}月</span>`).join("")}</div></div>
    ${MYTH[C.n] ? `<div class="myth"><div class="fact"><span class="l">${C.mw ? "天の川の物語" : "星座の物語"}</span></div><p>${esc(MYTH[C.n])}</p></div>` : ""}`;
}

// ---------- ページ書き出し ----------
const pages = [];
function write(url, html, { priority = 0.6, changefreq = "daily" } = {}) {
  const file = path.join(OUT, url, url.endsWith(".html") ? "" : "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (!url.endsWith(".html")) pages.push({ url, priority, changefreq });
}
function rmrf(d) { fs.rmSync(d, { recursive: true, force: true }); }
function copyDir(a, b) { fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a)) { const s = path.join(a, f), t = path.join(b, f); fs.statSync(s).isDirectory() ? copyDir(s, t) : fs.copyFileSync(s, t); } }

rmrf(OUT);
copyDir(path.join(SRC, "assets"), path.join(OUT, "assets"));
copyDir(path.join(SRC, "data"), path.join(OUT, "data"));
for (const f of fs.readdirSync(path.join(SRC, "static"))) fs.copyFileSync(path.join(SRC, "static", f), path.join(OUT, f));

// トップの「次の流星群」（極大の10日前から当日まで表示。2026-12-05〜）
function topNextEv() {
  const t0 = Date.UTC(...core.jstNow());
  const nev = core.eventsFrom(t0).filter(e => e.t >= t0 - core.DAY && e.t <= t0 + 10 * core.DAY).sort((a, b) => a.t - b.t)[0];
  if (!nev) return "";
  const x = new Date(nev.t), YX = EVENT_YEAR_EXTRA[nev.slug] || {}; // 年ごとの情報（国立天文台）があればそちらを出す
  return `  <section class="intro topnev"><div class="nextev"><span class="eb">次の流星群</span><b><a href="/event/${nev.slug}/">${nev.n}　${YX.when || `${x.getUTCMonth() + 1}月${x.getUTCDate()}日(${core.WD[x.getUTCDay()]})の夜`}</a></b><p>${YX.rate || nev.rate}。都道府県ごとの見頃の時間は<a href="/event/${nev.slug}/">こちら</a></p></div></section>
`;
}
// トップ
write("/", head({
  title: `${SITE.name}｜今夜、星はいつ見える？全国の星空予報と星座ガイド`,
  desc: "今夜何時から星が見えるかを30分ごとに予報。全国47都道府県の星空、今夜見える星座の星図、88星座の見つけ方と神話、流星群の見頃の時間と方角が分かります。",
  url: "/",
  jsonld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url + "/" }]
}) + topbar() + topNextEv() + (() => {
  // 12/24まで：プレゼント欄を予報の答えの直下に上げる（責任者決定 12/7）。12/25以降は元の位置に戻る。AdMaxは12/20に全ページから撤去（責任者決定）
  const [y, mo, d] = core.jstNow(); const giftSeason = y === 2026 && mo === 11 && d <= 24; // monthは0始まり
  return appHTML({ pi: TOKYO, qTag: "h1", giftUp: giftSeason, afterAnswer: giftSeason ? giftCard() : "" });
})() + `
  <section class="intro">
    <h2>${SITE.name}について</h2>
    <p>${SITE.name}は、雲の予報・空の暗さ・月明かりを組み合わせて、星が見える時間を30分ごとに予報するサイトです。日の入り後に空が十分暗くなる時刻や、月が沈む時刻も場所ごとに計算しています。上の検索から都道府県を選ぶと、その場所の今夜の見頃と、見える星座の位置が分かります。</p>
  </section>
  <section class="intro">
    <h2>星空観察ガイド</h2>
    <p class="sub">はじめての星空観察から、双眼鏡・望遠鏡の選び方、スマホでの撮り方まで。</p>
    ${guideCards()}
  </section>
` + footer() + tail({}), { priority: 1.0, changefreq: "hourly" });

// 流星群の見頃の時間（県ごと）。予報範囲内なら雲も考える
const today = Date.UTC(...core.jstNow());
function evWindow(e, pi, dd) {
  const P = PLACES[pi];
  if (dd >= 0 && dd <= 8) { const { best, slots } = core.meteorWindowAt(e, pi, dd, WEATHER); return best ? core.windowText(slots, best) : "条件が悪い"; }
  const dayStart = e.t - 9 * 3600e3 + 17 * 3600e3;
  const slots = Array.from({ length: 26 }, (_, i) => { const t = dayStart + i * 1800e3; const sa = core.sunAlt(t, P), mp = core.moonPos(t, P), il = core.illum(t).f, r = core.horiz(t, P.lat, P.lng, e.ra * 15 * core.R, e.de * core.R); const ml = mp.alt > 0 ? il * Math.min(1, (mp.alt + 5) / 30) : 0; return { t, v: sa < -18 && r.alt > 20 ? Math.sin(r.alt * core.R) * (1 - .6 * ml) : 0 }; });
  const ok = slots.filter(s => s.v > .15); return ok.length ? `${core.nx(ok[0].t)}${core.fmt(ok[0].t)}〜${core.nx(ok[ok.length - 1].t + 1800e3)}${core.fmt(ok[ok.length - 1].t + 1800e3)}` : "条件が悪い";
}

// 都道府県
const prefIndexBody = REGIONS.map(([s], k) => {
  const e = k + 1 < REGIONS.length ? REGIONS[k + 1][0] : PLACES.length;
  return `<h2>${REGIONS[k][1]}</h2><ul class="cards">${PLACES.slice(s, e).map((p, j) => {
    const pi = s + j, S = core.summary(pi, 0, WEATHER);
    return `<li><a href="/pref/${p.slug}/"><b>${p.full}</b><span>${S.best ? "今夜 " + core.windowText(S.slots, S.best) : "今夜は見えにくい"}</span></a></li>`;
  }).join("")}</ul>`;
}).join("");
write("/pref/", head({
  title: `都道府県別 今夜の星空予報｜${SITE.name}`,
  desc: "全国47都道府県の今夜の星空予報。星が見える時間帯を雲・月明かり・空の暗さから予報しています。",
  url: "/pref/", jsonld: [crumbsLD([["都道府県の星空", "/pref/"]])]
}) + topbar() + crumbs([["都道府県の星空"]]) + `<section class="intro"><h1>都道府県別 今夜の星空予報</h1><p>各都道府県の代表地点で、今夜星が見えそうな時間帯をまとめています。地名をクリックすると、30分ごとの見え具合と見える星座の星図が見られます。</p>${prefIndexBody}</section>` + footer() + tail({ place: TOKYO }), { priority: 0.8, changefreq: "hourly" });

// 宿リンク（楽天トラベル・もしも経由）。観察地の名前を楽天トラベルで検索しやすい語に
const STAY_KW = { "房総の内陸": "養老渓谷", "宮ヶ瀬・丹沢": "宮ヶ瀬", "清里・本栖湖": "清里", "曽爾高原（奈良）": "曽爾", "大川山": "まんのう", "白山麓": "白山", "大野": "大野市", "佐治": "佐治町" };
function travelURL(q) { const m = SITE.moshimoTravel; return `https://af.moshimo.com/af/c/click?a_id=${m.a_id}&p_id=${m.p_id}&pc_id=${m.pc_id}&pl_id=${m.pl_id}&url=${encodeURIComponent("https://kw.travel.rakuten.co.jp/keyword/Search.do?charset=utf-8&f_query=" + encodeURIComponent(q))}`; }
const STAY_TRIAL = new Set(["hokkaido", "nagano", "okayama", "fukuoka", "kumamoto", "okinawa"]); // 宿リンクの試験掲載県
function staySection(P) {
  if (!SITE.moshimoTravel || !STAY_TRIAL.has(P.slug)) return "";
  const spot = P.mw.replace(/（.*?）/g, ""), kw = STAY_KW[P.mw] || spot.split("・")[0];
  const m = SITE.moshimoTravel;
  return `
  <section class="intro stay">
    <h2>${esc(spot)}の近くに泊まって星を見る</h2>
    <p>星がいちばん多く見えるのは、月明かりがなく、街明かりから離れた場所の夜中から明け方にかけてです。観察地の近くに泊まれば、帰りの運転を気にせず、空がいちばん暗くなる時間までゆっくり星空を楽しめます。泊まる日は、上の予報で雲と月の条件がよい夜を選ぶのがおすすめです。</p>
    <div class="shopbtns stayb"><a class="shopbtn" href="${travelURL(kw)}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="no-referrer-when-downgrade">${esc(kw)}周辺の宿を探す</a><a class="shopbtn alt" href="${travelURL(P.full + " 星空")}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="no-referrer-when-downgrade">${P.full}の「星空」で探す</a></div>
    <img src="https://i.moshimo.com/af/i/impression?a_id=${m.a_id}&p_id=${m.p_id}&pc_id=${m.pc_id}&pl_id=${m.pl_id}" width="1" height="1" alt="" loading="lazy" style="border:none;position:absolute">
    <p class="fine">※楽天トラベルの検索結果へのリンクです（アフィリエイト広告を含みます）。</p>
  </section>`;
}
const UPD = WEATHER && WEATHER.updated ? (() => { const d = new Date(Date.parse(WEATHER.updated) + 9 * 3600e3); return { iso: WEATHER.updated, txt: `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}` }; })() : null;

PLACES.forEach((P, pi) => {
  const S = core.summary(pi, 0, WEATHER);
  const seasonal = CONS.filter(C => !C.mw && C.lv <= 2).map(C => ({ C, b: core.bestFor(C, S.slots, P) })).filter(o => o.b && o.b.alt >= 30).sort((a, b) => b.b.alt - a.b.alt).slice(0, 8);
  const easyTxt = P.b >= 8 ? "街明かりが強いため、見えるのは明るい星や一等星が中心です" : P.b >= 7 ? "街なかでも明るい星座なら形が分かります" : "少し郊外に出ると、たくさんの星が見えます";
  const desc = `${P.full}（${P.c}）の今日の星空予報。今夜の星空指数は${S.idx}。${S.best ? core.windowText(S.slots, S.best) + "が見頃。" : ""}星が見える時間を30分ごとに予報し、今夜見える星座や流星群の見頃、天の川が見える場所（${P.mw}）も紹介します。`;
  const nev = core.eventsFrom(today).filter(e => e.t >= today && e.t <= today + 60 * core.DAY).sort((a, b) => a.t - b.t)[0];
  const nevHTML = nev ? (() => { const x = new Date(nev.t), dd = Math.round((nev.t - today) / core.DAY); const w = evWindow(nev, pi, dd); return `<div class="nextev"><span class="eb">次の流星群</span><b><a href="/event/${nev.slug}/">${nev.n}</a>　${x.getUTCMonth() + 1}月${x.getUTCDate()}日(${core.WD[x.getUTCDay()]})の夜</b><p>${P.full}での見頃：${w === "条件が悪い" ? "この夜は条件が悪そうです" : w}　${nev.rate}</p></div>`; })() : "";
  write(`/pref/${P.slug}/`, head({
    title: `${P.full}の今日の星空予報｜星空指数・星が見える時間と見える星座 - ${SITE.name}`,
    desc, url: `/pref/${P.slug}/`, jsonld: [crumbsLD([["都道府県の星空", "/pref/"], [P.full + "の星空", null]]), { "@context": "https://schema.org", "@type": "WebPage", name: `${P.full}の今日の星空予報`, url: `${SITE.url}/pref/${P.slug}/`, ...(UPD ? { dateModified: UPD.iso } : {}) }]
  }) + topbar() + crumbs([["都道府県の星空", "/pref/"], [P.full]]) + `
  <section class="intro top-intro"><h1>${P.full}の今日の星空予報</h1>${UPD ? `<p class="upd">予報の更新：<time datetime="${UPD.iso}">${UPD.txt}</time>　雲の予報は3時間ごとに自動で更新しています</p>` : ""}${nevHTML}</section>
` + appHTML({ pi }) + `
  <section class="intro">
    <h2>${P.full}で星を見るなら</h2>
    <p>${P.full}の代表地点（${P.c}）の空の明るさは、9段階の「ボートル・スケール」で${P.b}ほどです。${easyTxt}。天の川を見たいときは、${esc(P.mw)}のような街明かりの少ない場所まで出かけるのがおすすめです。</p>
    ${seasonal.length ? `<p>今夜${P.full}で見やすい主な星座：${seasonal.map(o => `<a href="/seiza/${o.C.slug}/">${o.C.short}</a>（${core.nx(o.b.t)}${core.fmt(o.b.t)}ごろ・${core.dir(o.b.az)}の空）`).join("、")}</p>` : ""}
  </section>${staySection(P)}
  <section class="intro">
    <h2>この予報のしくみ</h2>
    <p>${P.full}の予報は、代表地点（${P.c}）の雲の予報（MET Norway）に、日の入り後に空が十分暗くなる時刻（天文薄明）、月の明るさと高さ、街明かりによる空の明るさを組み合わせて、30分ごとに星の見えやすさを計算しています。星空指数は、その夜いちばん条件のよい時間帯の見えやすさを100点満点で表したものです。雲の予報は3時間ごとに更新され、そのたびにこのページの予報も新しくなります。</p>
  </section>
` + footer() + tail({ place: pi }), { priority: 0.9, changefreq: "hourly" });
});

// 星座
const SEASONS = ["春の星座", "夏の星座", "秋の星座", "冬の星座", "一年中見える星座", "日本からはほぼ見えない星座"];
write("/seiza/", head({
  title: `88星座の一覧と見つけ方｜${SITE.name}`,
  desc: "全88星座の一覧。季節ごとの星座の見つけ方、見頃の月、有名な星、星座の神話をまとめています。",
  url: "/seiza/", jsonld: [crumbsLD([["88星座", "/seiza/"]])]
}) + topbar() + crumbs([["88星座"]]) + `<section class="intro"><h1>88星座の一覧</h1><p>全天にある88の星座を、見やすい季節ごとに分けています。見頃は東京で夜9時ごろに高く昇る月です。</p>
${SEASONS.map(s => `<h2>${s}</h2><ul class="cards">${CONS.filter(C => C.season === s && !C.mw).map(C => `<li><a href="/seiza/${C.slug}/"><b>${C.short}</b><span>${C.star ? esc(C.star) : esc(C.note)}</span></a></li>`).join("")}</ul>`).join("")}
<h2>天の川</h2><ul class="cards"><li><a href="/seiza/milky-way/"><b>天の川</b><span>夏の濃い部分が見える時期と場所</span></a></li></ul></section>` + footer() + tail({}), { priority: 0.8, changefreq: "weekly" });

// 星座の漢字表記（「射手座 いつ見える」などで検索されるため）
const KANJI = { "おひつじ座": "牡羊座", "おうし座": "牡牛座", "ふたご座": "双子座", "かに座": "蟹座", "しし座": "獅子座", "おとめ座": "乙女座", "てんびん座": "天秤座", "さそり座": "蠍座", "いて座": "射手座", "やぎ座": "山羊座", "みずがめ座": "水瓶座", "うお座": "魚座", "はくちょう座": "白鳥座", "こと座": "琴座", "わし座": "鷲座", "おおぐま座": "大熊座", "こぐま座": "小熊座", "くじら座": "鯨座", "おおいぬ座": "大犬座", "こいぬ座": "小犬座", "カシオペヤ座": "カシオペア座", "かんむり座": "冠座", "へびつかい座": "蛇遣座", "うしかい座": "牛飼座", "ぎょしゃ座": "馭者座" };
const TITLE_V2 = new Set(["orion", "taurus", "leo", "cassiopeia", "scorpius"]);
// 星占いの12星座の期間（「やぎ座 いつ」などは誕生日の期間を探している人も多いため。2026-11-28〜試験）
const ZODIAC = { aries: ["牡羊座", "3月21日〜4月19日"], taurus: ["牡牛座", "4月20日〜5月20日"], gemini: ["双子座", "5月21日〜6月21日"], cancer: ["蟹座", "6月22日〜7月22日"], leo: ["獅子座", "7月23日〜8月22日"], virgo: ["乙女座", "8月23日〜9月22日"], libra: ["天秤座", "9月23日〜10月23日"], scorpius: ["蠍座", "10月24日〜11月22日"], sagittarius: ["射手座", "11月23日〜12月21日"], capricornus: ["山羊座", "12月22日〜1月19日"], aquarius: ["水瓶座", "1月20日〜2月18日"], pisces: ["魚座", "2月19日〜3月20日"] };
const ZODIAC_NOTE = new Set(["capricornus", "aquarius", "gemini"]);
// 月ごとの見える時間帯の表（「オリオン座 何月」「おうし座 いつ」など時期を探す検索向け。2026-12-26〜 orion/taurus/sagittarius で試験、gemini/leo/virgo は比較用）
const MONTH_TABLE = new Set(["orion", "taurus", "sagittarius"]);
function monthTable(C, P) {
  const [y] = core.jstNow(), hm = t => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
  const rows = Array.from({ length: 12 }, (_, m) => {
    const t0 = Date.UTC(y, m, 15, 8, 0); // 15日 17:00 JST
    let a = null, b = null, top = null;
    for (let i = 0; i <= 13 * 6; i++) { const t = t0 + i * 600e3; if (core.sunAlt(t, P) < -12) { const alt = core.conPos(t, P, C).alt; if (alt >= 20) { if (a == null) a = t; b = t; if (!top || alt > top.alt) top = { t, alt }; } } }
    const t21 = Date.UTC(y, m, 15, 12, 0), p21 = core.conPos(t21, P, C);
    const nx = t => (new Date(t + 9 * 3600e3).getUTCDate() !== 15 ? "翌" : "");
    return { m: m + 1, a, b, top, hrs: a ? (b - a) / 3600e3 : 0, txt: a ? `${nx(a)}${hm(a)}〜${nx(b)}${hm(b)}` : "夜は見えない（昼の空にある）", at21: p21.alt >= 20 ? `${core.dir(p21.az)}の${core.height(p21.alt)}` : "夜9時には見えない" };
  });
  const seen = rows.filter(r => r.hrs >= 1).map(r => r.m);
  return { rows, seen };
}
CONS.forEach(C => {
  const P = PLACES[TOKYO], bm = core.bestMonths(C, P), months = core.monthRange(bm), fam = core.famousOf(C);
  const maxAlt = 90 - Math.abs(P.lat - C.de);
  const where = PLACES.filter(p => 90 - Math.abs(p.lat - C.de) > 2).map(p => p.p);
  const alias = KANJI[C.short] ? `（${KANJI[C.short]}）` : "";
  const circ = C.de > 90 - P.lat;
  const dir = C.de > P.lat ? (circ ? "北の空" : "北の空の高いところ") : maxAlt >= 75 ? "頭の真上近く" : maxAlt < 30 ? "南の低い空" : "南の空";
  const invisible = maxAlt <= 2;
  // タイトル改善の試験（2026-11-21〜、SEO_LOG.md に記録。他の星座ページは比較用にそのまま）
  const v2 = TITLE_V2.has(C.slug) && !C.mw && !invisible;
  const title = C.mw ? `天の川はいつ見える？見える時期・時間・場所｜${SITE.name}`
    : invisible ? `${C.short}は日本から見える？見える場所と時期｜${SITE.name}`
    : v2 ? (circ ? `${C.short}${alias}はいつ見える？一年中・${dir}｜今夜の方角と見つけ方` : `${C.short}${alias}はいつ見える？${months}の夜・${dir}｜今夜見える時刻と方角`)
    : `${C.short}${alias}はいつ見える？見える時期・時間・方角｜${SITE.name}`;
  const h1 = C.mw ? "天の川はいつ見える？見える時期と場所" : invisible ? `${C.short}は日本から見える？` : `${C.short}${alias}はいつ見える？`;
  const shift = bm.length && bm.length < 12 ? `見頃より前の月は夜おそく、後の月は夕方の早い時間に見えます。` : "";
  const lead = invisible
    ? `${C.short}${alias}は、東京など本州の多くの場所からは地平線の上に昇らない南の星座です。${where.length ? `日本では${where.join("・")}などから、南の地平線すれすれに見えることがあります。` : "日本からは見ることができません。"}`
    : circ ? `<b>${C.short}${alias}は一年中見える星座です。</b>北極星のまわりを回っていて、本州では地平線の下に沈みません。特に見やすいのは${months ? `${months}ごろの夜9時、` : ""}${dir}の高いところにあるときです。${C.star ? `目印は${esc(C.star)}。` : ""}`
    : `<b>${C.short}${alias}がよく見えるのは${months ? `${months}ごろ` : ""}の夜9時ごろ、${dir}です。</b>${shift}${C.star ? `目印は${esc(C.star)}。` : ""}${esc(C.note)}。`;
  const plainLead = lead.replace(/<[^>]+>/g, "");
  const desc = invisible ? `${plainLead}`.slice(0, 160)
    : v2 ? `${C.short}${alias}は${circ ? `一年中見える星座で、特に${months}ごろの夜9時に${dir}の高いところ` : `${C.season.replace("の星座", "")}の星座。${months}ごろの夜9時に${dir}`}に見えます。今夜あなたの場所で何時にどの方角に見えるかを表示。見つけ方${fam.length ? `や${fam.slice(0, 2).join("・")}など有名な星` : ""}も紹介します。`.slice(0, 160)
    : `${C.short}${alias}はいつ見える？${circ ? "一年中見える星座で、" : ""}見頃は${months || "—"}の夜9時ごろ、${dir}。今夜あなたの場所で見える時刻と方角、見つけ方${fam.length ? `、${fam.slice(0, 2).join("・")}など有名な星` : ""}、神話を紹介します。`.slice(0, 160);
  const MT = MONTH_TABLE.has(C.slug) && !C.mw && !invisible && !circ ? (() => {
    const { rows, seen } = monthTable(C, P), mr = core.monthRange(seen);
    const faq = [
      [`${C.short}${alias}は何月に見える？`, `東京で夜のうちに見えるのは${mr}ごろです。特に見やすいのは${months}ごろで、夜9時ごろに${dir}に見えます。${shift}`],
      [`${C.short}は今日何時に見える？`, `このページの上の予報で、今夜あなたの場所で${C.short}が見える時刻と方角、雲の予報が分かります。都道府県は上の検索から変えられます。`]
    ];
    const html = `<h2>${C.short}が見える時期と時間（月ごと）</h2><p class="sub">東京で毎月15日に、空が暗く、${C.short}が地平線から20度以上の高さにある時間帯です（当サイトで計算）。星座が昇る・沈む時刻は、月のはじめは表より1時間ほどおそく、月の終わりは1時間ほど早くなります。</p><div class="tablewrap"><table class="evtable"><thead><tr><th>月</th><th>見える時間帯</th><th>夜9時の位置</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.m}月</td><td>${r.txt}</td><td>${r.at21}</td></tr>`).join("")}</tbody></table></div><h3>よくある質問</h3><dl class="faq">${faq.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join("")}</dl>`;
    return { faq, html };
  })() : null;
  write(`/seiza/${C.slug}/`, head({
    title, desc, url: `/seiza/${C.slug}/`,
    jsonld: [crumbsLD([["88星座", "/seiza/"], [C.short, null]]), ...(MT ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: MT.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] : [])]
  }) + topbar() + crumbs([["88星座", "/seiza/"], [C.short]]) + `
  <section class="intro top-intro"><h1>${h1}</h1><p>${lead}</p>${ZODIAC_NOTE.has(C.slug) && ZODIAC[C.slug] ? `<div class="nextev zodiac"><b>星占いの「${ZODIAC[C.slug][0]}」の期間は？</b><br>星占い（誕生日の星座）の${ZODIAC[C.slug][0]}は、<b>${ZODIAC[C.slug][1]}ごろ</b>に生まれた人の星座です（区切りの日は年や占いによって1日ほど前後します）。これは「生まれた日に、太陽がその星座のあたりにあった」という意味なので、誕生日のころは${C.short}が昼の空にあって、夜空では見えません。夜空の${C.short}が見やすいのは、上のとおり${months}ごろの夜です。</div>` : ""}</section>
` + appHTML({ pi: TOKYO, targetFirst: true, staticCard: staticCard(C) }) + (MT ? `  <section class="intro extra">${MT.html}</section>
` : "") + (SEIZA_EXTRA[C.slug] ? `  <section class="intro extra">${SEIZA_EXTRA[C.slug]}</section>
` : "") + footer() + tail({ target: C.n }), { priority: C.lv <= 2 ? 0.8 : 0.6, changefreq: "weekly" });
});

// イベント
// 過去の流星群のページも残す（消すと404になるため）。2026年分から、来年分まで
const allEv = [...core.eventsFrom(Date.UTC(Y - 1, 6, 1)), ...core.eventsFrom(today)].filter((e, i, a) => e.y >= 2026 && a.findIndex(x => x.slug === e.slug) === i).sort((a, b) => a.t - b.t);
write("/event/", head({
  title: `流星群カレンダー ${Y}–${Y + 1}｜見頃の日・時間・方角 - ${SITE.name}`,
  desc: "主な流星群の極大日と見頃の時間、月明かりの条件をまとめた流星群カレンダー。都道府県ごとの見頃の時間も分かります。",
  url: "/event/", jsonld: [crumbsLD([["流星群カレンダー", "/event/"]])]
}) + topbar() + crumbs([["流星群カレンダー"]]) + `<section class="intro"><h1>流星群カレンダー</h1><p>主な流星群の極大日（いちばん多く流れる日）と、その夜の月明かりの条件です。極大日は年によって1日ほど前後します。</p>
<ul class="cards">${allEv.filter(e => e.t >= today).map(e => { const x = new Date(e.t), f = core.illum(e.t + 16 * 3600e3).f; return `<li><a href="/event/${e.slug}/"><b>${x.getUTCFullYear()}/${x.getUTCMonth() + 1}/${x.getUTCDate()}${e.pre ? `夜〜${e.d[0]}/${e.d[1]}明け方` : ""} ${e.n}</b><span>${e.rate}・月明かり${f < .3 ? "少なめ" : f < .65 ? "やや邪魔" : "強い"}</span></a></li>`; }).join("")}</ul></section>` + footer() + tail({}), { priority: 0.8, changefreq: "daily" });

allEv.forEach(e => {
  const x = new Date(e.t), date = `${x.getUTCFullYear()}年${x.getUTCMonth() + 1}月${x.getUTCDate()}日(${core.WD[x.getUTCDay()]})`;
  const dd = Math.round((e.t - today) / core.DAY), f = core.illum(e.t + 16 * 3600e3).f;
  const rows = PLACES.map((P, pi) => `<tr><td><a href="/pref/${P.slug}/">${P.full}</a></td><td>${evWindow(e, pi, dd)}</td></tr>`).join("");
  const C = CONS.find(c => c.n === e.c), YX = e.t >= today - core.DAY ? EVENT_YEAR_EXTRA[e.slug] : null;
  write(`/event/${e.slug}/`, head({
    title: (YX && YX.title) || `${e.n} ${e.y}の見頃はいつ？時間・方角・月明かり｜${SITE.name}`,
    desc: (YX && YX.desc) || `${e.n}の極大は${date}。${e.rate}。都道府県ごとの見頃の時間、流れ星が飛んでくる方向、月明かりの条件をまとめています。`,
    url: `/event/${e.slug}/`,
    jsonld: [crumbsLD([["流星群カレンダー", "/event/"], [`${e.n} ${e.y}`, null]]), ...(YX && YX.faq ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: YX.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] : [])]
  }) + topbar() + crumbs([["流星群カレンダー", "/event/"], [`${e.n} ${e.y}`]]) + `
  <section class="intro top-intro"><h1>${(YX && YX.h1) || `${e.n} ${e.y}の見頃`}</h1>${e.t < today - core.DAY ? (() => { const nx = allEv.find(z => z.k === e.k && z.t >= today); const nd = nx && new Date(nx.t); return `<div class="nextev"><span class="eb">この流星群は終わりました</span><b>${nx ? `次回は<a href="/event/${nx.slug}/">${nd.getUTCFullYear()}年${nd.getUTCMonth() + 1}月${nd.getUTCDate()}日の夜</a>です` : "次回の日程は流星群カレンダーで確認できます"}</b><p>今後の流星群は<a href="/event/">流星群カレンダー</a>にまとめています。</p></div>`; })() : ""}
    <dl class="evfacts"><dt>極大</dt><dd>${(YX && YX.peak) || `${date}の夜`}</dd><dt>流れる数</dt><dd>${(YX && YX.rate) || e.rate}</dd><dt>放射点</dt><dd><a href="/seiza/${C ? C.slug : ""}/">${e.c}</a>の方向</dd><dt>月明かり</dt><dd>${f < .3 ? "少なめで好条件" : f < .65 ? "やや邪魔" : "強め"}（月の輝き${Math.round(f * 100)}%）</dd></dl>
    <p>${e.tip}${/空全体/.test(e.tip)?"":"流れ星は放射点を中心に四方へ飛ぶので、放射点だけを見つめるより、空を広く見渡すのがコツです。"}目が暗さに慣れるまで15分ほどかかるので、スマホの画面はできるだけ見ないようにしましょう。</p>
  </section>
` + (YX ? `  <section class="intro extra">${YX.html}${YX.faq ? `<h3>よくある質問</h3><dl class="faq">${YX.faq.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join("")}</dl>` : ""}</section>
` + (YX.prep ? eventPrep(e) : "") : "") + appHTML({ pi: TOKYO, noKit: !!(YX && YX.prep) }) + `
${EVENT_EXTRA[e.k] ? `  <section class="intro extra">${EVENT_EXTRA[e.k]}<p>見るときのコツは<a href="/guide/meteor/">流星群をたくさん見るコツ</a>で詳しく紹介しています。</p></section>` : ""}
  <section class="intro">
    <h2>都道府県ごとの見頃の時間</h2>
    <p class="sub">${dd >= 0 && dd <= 8 ? "雲の予報を含めた" : "雲を考えず、空の暗さ・放射点の高さ・月明かりから計算した"}見頃の時間帯です（各県の代表地点）。${e.pre ? `「翌」は${x.getUTCMonth() + 1}月${x.getUTCDate()}日の夜から明けた${e.d[0]}月${e.d[1]}日の未明のことです。` : ""}</p>
    <div class="tablewrap"><table class="evtable"><thead><tr><th>都道府県</th><th>見頃の時間</th></tr></thead><tbody>${rows}</tbody></table></div>
  </section>
` + footer() + tail({ target: e.c, day: dd >= 0 && dd <= 3 ? dd : undefined }), { priority: 0.8, changefreq: "daily" });
});

// 星空観察ガイド（読みもの）
write("/guide/", head({
  title: `星空観察ガイド｜はじめ方・道具の選び方・撮り方 - ${SITE.name}`,
  desc: "星空観察のはじめ方、流星群の見方、子どもと星を見るコツ、双眼鏡・望遠鏡の選び方、スマホでの星空撮影まで。星を見るのに役立つ読みものをまとめています。",
  url: "/guide/", jsonld: [crumbsLD([["星空観察ガイド", "/guide/"]])]
}) + topbar() + crumbs([["星空観察ガイド"]]) + `<section class="intro"><h1>星空観察ガイド</h1><p>星を見に出かける前に知っておくと役立つことを、テーマごとにまとめています。はじめての人は「はじめての星空観察ガイド」から読んでみてください。</p>${guideCards()}</section>` + footer() + tail({}), { priority: 0.8, changefreq: "weekly" });
GUIDES.forEach(g => {
  const rel = (g.related || []).map(k => GUIDES.find(x => x.slug === k)).filter(Boolean);
  write(`/guide/${g.slug}/`, head({
    title: `${g.title}｜${SITE.name}`, desc: g.desc, url: `/guide/${g.slug}/`,
    jsonld: [crumbsLD([["星空観察ガイド", "/guide/"], [g.h1, null]]), { "@context": "https://schema.org", "@type": "Article", headline: g.h1, description: g.desc, datePublished: g.iso || "2026-10-26", dateModified: g.iso || "2026-10-26", author: { "@type": "Person", name: `${SITE.name} 運営者`, url: SITE.url + "/about/" }, publisher: { "@type": "Organization", name: SITE.name, url: SITE.url } }]
  }) + topbar() + crumbs([["星空観察ガイド", "/guide/"], [g.h1]]) + `
  <article class="doc guide">
    <h1>${g.h1}</h1>
    <p class="meta">${g.date || GUIDE_DATE}更新　文：<a href="/about/">${SITE.name}（個人運営）</a></p>
    <p class="lead">${g.lead}</p>
    ${g.body}
    <aside class="cta"><b>今夜、星は見える？</b><p>雲・空の暗さ・月明かりから、星が見える時間を30分ごとに予報しています。</p><a class="btnlink" href="/">今夜の星空予報を見る</a></aside>
    ${rel.length ? `<h2>あわせて読みたい</h2>${guideCards(rel)}` : ""}
  </article>
` + footer() + tail({}), { priority: 0.7, changefreq: "monthly" });
});

// 宇宙好きの子へのプレゼント（年齢別）
{
  const G = [
    ["3〜5歳", "まずは「きれい」「ふしぎ」から。毎日目に入るものがおすすめです。", [
      ["おやすみ星空ライト", "天井や壁に星を映すライト。寝る前の部屋が小さなプラネタリウムに。タイマー付きだと寝落ちしても安心です。", "星空 プロジェクター ライト 子供", "light"],
      ["宇宙の絵本", "月や星を主人公にした絵本は、寝る前の読み聞かせにぴったり。「宇宙 絵本」で探すと、写真が中心のものからお話のものまであります。", "宇宙 絵本 幼児", "book"],
      ["光る星のシール", "天井に貼ると、電気を消したあとにぼんやり光ります。自分で星座の形に貼ってみるのも楽しい遊びです。", "蓄光 星 シール 天井", "sticker"]]],
    ["年長さん（入学準備）", "来年の春に小学生になる子へ。毎日使うものだからこそ、宇宙好きの気持ちに合うものを。", [
      ["地球NASAランドセル", "NASAのために開発された衝撃吸収素材「テンパーフォーム」を肩ベルトと背中に使った、体への負担を減らすランドセルです。大容量モデルでも約1.2kgと軽く、日本製で6年間の修理保証つき。名前のとおり「地球」がモチーフで、宇宙好きの子にぴったりです。", null, "bag", "randoseru"]]],
    ["小学校低学年", "「なんで？」が一番多い時期。調べる道具があると、興味が長続きします。", [
      ["宇宙の図鑑", "「講談社の動く図鑑MOVE 宇宙」や「小学館の図鑑NEO 宇宙」など。DVD付きの巻なら、映像から入れるので本が苦手な子にも。", "図鑑 宇宙 DVD付き", "zukan"],
      ["家庭用プラネタリウム", "部屋の天井いっぱいに星空を映せます。おもちゃ売り場のものより、映る星の数や明るさで選ぶのがおすすめ。", "家庭用 プラネタリウム", "dome"],
      ["月球儀", "地球儀の月版。クレーターや「海」の名前が書いてあり、実際の月と見比べると発見があります。", "月球儀", "moon"]]],
    ["小学校高学年〜", "自分で見て、自分で調べる年ごろ。本物を見る体験が一番の刺激になります。", [
      ["はじめての天体望遠鏡", "月のクレーターや土星の輪を見たいなら、口径70mm前後の屈折式が入門の定番です。組み立てが簡単なものを選ぶと、使わなくなりにくいです。", "天体望遠鏡 初心者 屈折式", "scope"],
      ["双眼鏡（7×50か8×42）", "望遠鏡より手軽で、すばるや月をすぐに見られます。家族のレジャーにも使えます。", "双眼鏡 7x50", "bino"],
      ["星座早見盤", "日付と時刻を合わせると、今見える星座が分かる道具。1,000円前後からあり、スマホより目が暗さに慣れやすいのも利点です。", "星座早見盤", "disk"],
      ["科学実験キット", "宇宙に限らず「試してみる」楽しさを知ると、理科全体が好きになります。", "科学 実験キット 小学生", "lab"]]],
    ["大人にも", "星や宇宙が好きなのは子どもだけではありません。家族へのプレゼントや、自分へのごほうびにも。", [
      ["宇宙の写真集", "ハッブルやジェームズ・ウェッブ宇宙望遠鏡が撮った星雲や銀河の写真集は、眺めているだけで時間を忘れます。リビングに置いておくと、子どもも自然に手に取ります。", "宇宙 写真集 ウェッブ", "book"],
      ["本格派の家庭用プラネタリウム", "おもちゃとは別物の、数万〜数百万個の星を映すタイプがあります。部屋を暗くして寝転べば、大人のリラックスタイムにも。", "家庭用プラネタリウム 本格 ホームスター", "dome"],
      ["隕石の標本・アクセサリー", "数十億年前に宇宙で生まれた石を、手のひらにのせられます。小さな標本なら数千円から。話のタネになる贈り物です。", "隕石 標本", "rock"],
      ["スマホで星を撮る三脚", "最近のスマホは夜景モードで星も写ります。しっかりした三脚とリモコンがあれば、流星群や天の川の撮影にも挑戦できます。", "スマホ 三脚 リモコン 星空 撮影", "cam"],
      ["星に名前をつけるギフト", "星をひとつ選んで名前をつけ、命名証明書とメッセージカードにして贈るギフトです。誕生日や結婚記念日、プロポーズなど「特別な日」の演出に。※天文学で使われる正式な星の名前になるわけではなく、記念として楽しむギフトです。", null, "namestar", "starname"],
      ["自動導入の天体望遠鏡", "見たい天体を選ぶと、望遠鏡が自動でそちらを向くタイプ。星座に詳しくなくても、土星の輪や木星のしま模様をすぐに見られます。", "天体望遠鏡 自動導入", "scope"]]]
  ];
  const any = !!shopLink("x");
  const body = G.map(([age, lead, items], i) => `<h2 id="age${i + 1}">${age}</h2><p>${lead}</p><ul class="giftlist">${items.map(([n, d, q, ic, dk]) => `<li>${icon(ic)}<div><b>${n}</b><p>${d}</p></div>${dk ? directBtn(dk) : shopBtns(q)}</li>`).join("")}</ul>`).join("");
  const jump = `<nav class="agejump" aria-label="年齢で選ぶ">${G.map(([age], i) => `<a href="#age${i + 1}">${age}</a>`).join("")}</nav>`;
  write("/gift/", head({
    title: `宇宙好きの子へのプレゼント｜年齢別・大人向けのおすすめ - ${SITE.name}`,
    desc: "宇宙や星が好きな子どもへのプレゼントを年齢別に紹介。おやすみ星空ライト、宇宙の図鑑、家庭用プラネタリウム、はじめての天体望遠鏡、大人も楽しめる写真集や隕石の標本まで、選び方のポイントをまとめました。",
    url: "/gift/", jsonld: [crumbsLD([["宇宙好きの子へのプレゼント", null]])]
  }) + topbar() + crumbs([["宇宙好きの子へのプレゼント"]]) + `<section class="intro gift">
    ${any ? '<p class="prnote">PR：このページにはアフィリエイト広告（商品へのリンク）が含まれます。</p>' : ""}
    <h1>宇宙好きの子へのプレゼント</h1>
    <p>「星ってなんで光るの？」「宇宙ってどこまであるの？」。そんな質問が増えてきたら、興味を伸ばすチャンスです。年齢ごとに、宇宙や星への興味を育てやすいプレゼントをまとめました。最後に、大人が楽しめるものも紹介しています。</p>
    ${jump}
    ${body}
    <h2>どれを選ぶか迷ったら</h2>
    <p>高価な道具より、「毎日なんとなく目に入るもの」のほうが興味は続きやすいものです。そして一番効くのは、プレゼントを渡したあと、一緒に本物の空を見上げる時間です。<a href="/">今夜、星が見える時間</a>や<a href="/event/">流星群の日</a>を調べて、親子で外に出てみてください。</p>
    ${any ? `<p class="kv">「Amazon」「楽天」のリンク先は各サイトの検索結果、「公式サイトで見る」は各商品の公式サイトです。商品の値段や在庫はリンク先でご確認ください。</p>` : ""}
  </section>
` + footer() + tail({}), { priority: 0.8, changefreq: "weekly" });
}

// 運営者情報・プライバシー・お問い合わせ
function plain(url, title, h1, body) {
  write(url, head({ title: `${title}｜${SITE.name}`, desc: `${SITE.name}の${title}です。`, url }) + `  <header class="top"><a class="brand" href="/">${SITE.name}</a></header>` + crumbs([[title]]) + `<article class="doc"><h1>${h1}</h1>${body}</article>` + footer() + `</div>
<script>(function(){var c=document.getElementById("bg");if(!c)return;var x=c.getContext("2d");c.width=innerWidth;c.height=innerHeight;for(var i=0;i<150;i++){x.fillStyle="rgba(238,241,247,"+(.15+Math.random()*.5)+")";x.fillRect(Math.random()*c.width,Math.random()*c.height,1,1)}})();</script>
</body></html>`, { priority: 0.3, changefreq: "monthly" });
}
plain("/about/", "運営者情報", "運営者情報", `
<dl class="evfacts"><dt>サイト名</dt><dd>${SITE.name}</dd><dt>URL</dt><dd>${SITE.url}</dd><dt>運営</dt><dd>${SITE.name}（個人運営）</dd><dt>お問い合わせ</dt><dd><a href="https://docs.google.com/forms/d/e/1FAIpQLSeZHrX0iSiCY8pR-OayCDWHadv7Zx7lC0Hdc2aHDNGcq4nycg/viewform" target="_blank" rel="noopener">お問い合わせフォーム</a></dd></dl>
<h2>このサイトについて</h2>
<p>${SITE.name}は、「今夜、星はいつ見えるのか」に答えるための星空情報サイトです。雲の予報、日の入り後の空の暗さ、月明かりを組み合わせて、星が見える時間帯を30分ごとに予報しています。あわせて、今夜見える星座の星図、88星座の見つけ方と神話、流星群の見頃の時間と方角を紹介しています。</p>
<h2>データについて</h2>
<p>雲の予報は、ノルウェー気象局（MET Norway）が公開している予報データ（CC BY 4.0）を加工して使っています。日の入り・薄明・月の満ち欠けと位置・星座の位置は、公開されている天文計算式をもとに当サイトで計算しています。雲の予報は3時間ごとに自動で取り込み、そのたびに全国47都道府県の予報ページを作り直しています。予報は外れることがあり、また計算には数分程度の誤差があります。</p>
<h2>運営者について</h2>
<p>${SITE.name}は、星空観察と宇宙が好きな個人が運営しているサイトです。「今夜、星は見えるのか」「流れ星は何時ごろ見ればいいのか」を、天気予報と同じくらい手軽に確かめられる場所がほしいと考えて作りました。予報の計算からページの文章まで、ひとりで作って更新しています。ご意見やご指摘は<a href="/contact/">お問い合わせフォーム</a>からお送りください。</p>
<h2>記事の作り方</h2>
<p><a href="/guide/">星空観察ガイド</a>や星座・流星群の解説は、国立天文台やNASAなどの公的機関・研究機関が公開している情報や、天文学の一般的な知見をもとに、はじめての人にもわかりやすい言葉で書いています。数値（距離・明るさ・温度など）には観測や研究によって幅があるものもあるため、「約」「ほど」などの表現を使っています。内容に誤りを見つけた場合は、<a href="/contact/">お問い合わせ</a>からお知らせください。確認のうえ修正します。</p>
<h2>広告について</h2>
<p>当サイトは、運営費をまかなうためにアフィリエイト広告を利用しています。商品を紹介するページには、その旨を表示しています。紹介する商品は、星空観察や宇宙への興味に役立つかどうかを基準に選んでいます。</p>`);

plain("/privacy/", "プライバシーポリシー", "プライバシーポリシー", `
<h2>広告について</h2>
<p>当サイトでは現在、第三者配信の広告サービス（ディスプレイ広告）は利用していません。商品やサービスを紹介するリンクの一部はアフィリエイト広告です。リンク先の事業者（もしもアフィリエイト、Amazon、楽天など）は、紹介の成果を計測するために Cookie（クッキー）を使用することがあります。Cookie はブラウザの設定で無効にできます。</p>
<h2>アフィリエイトについて</h2>
<p>当サイトはアフィリエイト広告を利用しています。当サイトは Amazon.co.jp を宣伝しリンクすることによってサイトが紹介料を獲得できる手段を提供することを目的に設定されたアフィリエイトプログラムである、Amazon アソシエイト・プログラムの参加者です。</p>
<h2>アクセス解析について</h2>
<p>当サイトでは、サイトの改善のためにアクセス解析ツールを利用することがあります。解析ツールはトラフィックデータの収集のために Cookie 等を使用することがありますが、このデータは匿名で収集されており、個人を特定するものではありません。</p>
<h2>ブラウザへの保存について</h2>
<p>当サイトは、最後に選んだ場所や星座を次回も表示するため、お使いのブラウザ内（ローカルストレージ）に保存します。この情報が当サイトのサーバーに送られることはありません。</p>
<h2>お問い合わせでいただく個人情報について</h2>
<p>お問い合わせフォーム（Googleフォーム）では、お名前（ニックネーム）とメールアドレスを任意でお預かりすることがあります。いただいた情報は、お問い合わせへの返信と、サイトの改善のためにのみ利用し、法令に基づく場合を除いて第三者に提供することはありません。</p>
<h2>免責事項</h2>
<p>当サイトの予報や計算結果は、正確さに努めていますが、内容を保証するものではありません。当サイトの情報を利用したことで生じた損害について、一切の責任を負いかねます。夜間に屋外へ出かける際は、足元や周囲の安全、私有地への立ち入りなどに十分ご注意ください。</p>
<h2>著作権について</h2>
<p>当サイトの文章や画像の無断転載を禁止します。雲の予報データは MET Norway（CC BY 4.0）によるものです。</p>
<p class="kv">制定日：${Y}年10月16日</p>`);

plain("/contact/", "お問い合わせ", "お問い合わせ", `
<p>${SITE.name}へのご意見・ご感想、情報の誤りのご指摘などは、下のお問い合わせフォーム（Googleフォーム）からお送りください。返信をご希望の場合は、フォームにメールアドレスをご記入ください。</p>
<p><a class="btnlink" href="https://docs.google.com/forms/d/e/1FAIpQLSeZHrX0iSiCY8pR-OayCDWHadv7Zx7lC0Hdc2aHDNGcq4nycg/viewform" target="_blank" rel="noopener">お問い合わせフォームを開く</a></p>
<p class="kv">いただいた内容は、お問い合わせへの対応とサイトの改善のためにのみ使用します。詳しくは<a href="/privacy/">プライバシーポリシー</a>をご覧ください。</p>
<p class="kv">内容によってはお返事できない場合があります。あらかじめご了承ください。</p>`);

// 404
fs.writeFileSync(path.join(OUT, "404.html"), head({ title: `ページが見つかりません｜${SITE.name}`, desc: "ページが見つかりません。", url: "/404.html", noindex: true }) + `  <header class="top"><a class="brand" href="/">${SITE.name}</a></header><article class="doc"><h1>ページが見つかりません</h1><p>URLが変わったか、ページが削除された可能性があります。<a href="/">トップページ</a>から探してください。</p></article></div></body></html>`);

// サイトマップ・robots
const lastmod = BUILD_TIME.toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `  <url><loc>${SITE.url}${p.url}</loc><lastmod>${lastmod}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority.toFixed(1)}</priority></url>`).join("\n")}
</urlset>
`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

console.log(`built ${pages.length} pages -> dist/ (weather: ${WEATHER ? WEATHER.updated : "none"})`);
