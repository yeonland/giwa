const UI = {
  ko: {
    series:"그림으로 읽는 우리 문화유산", chapter:"남해안 성곽 편",
    plan:"성곽 모식도", hint:"궁금한 곳을 눌러 보세요",
    search:"이름이나 모양 검색 · 예) 도랑", none:"결과가 없어요. ‘성문 앞’이나 ‘도랑’은 어때요?",
    spot:"현장에서 찾는 법", more:"이름 · 관련 용어 · 출처", related:"관련 용어", sources:"참고 자료",
    names:"한자와 다른 이름", lang:"EN", switchLang:"Switch to English", care:"어허, 성벽에 오르기 전엔 출입 안내를 살펴보시오.", done:"허허, 다섯 곳을 다 살펴보셨구려!"
  },
  en: {
    series:"Korean heritage illustrated", chapter:"South coast fortresses",
    plan:"Fortress diagram", hint:"Tap a feature to explore",
    search:"Search by name or shape", none:"No matches. Try “gate” or “ditch”.",
    spot:"How to spot it", more:"Names, related features and sources", related:"Related features", sources:"References",
    names:"Korean name and Hanja", lang:"한국어", switchLang:"한국어로 전환", care:"Please check the signs before walking on the walls.", done:"You’ve explored all five features!"
  }
};
const $ = selector => document.querySelector(selector);
const byId = Object.fromEntries(TERMS.map(t => [t.id,t]));
const input = $("#search"), results = $("#results"), card = $("#card");
let lang = "ko", current;

function esc(value) {
  return String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    .replaceAll('"',"&quot;").replaceAll("'","&#39;");
}
function shortName(t) {
  return t.title[lang].split(" (")[0];
}
for (const t of TERMS) {
  for (const r of t.relations) if (!byId[r.target]) console.warn("Unknown term",r.target);
  const button = document.createElement("button");
  button.dataset.go = t.id;
  button.className = "choice";
  $("#choices").append(button);
}

function render() {
  const u = UI[lang], t = current;
  document.documentElement.lang = lang;
  document.title = "오호! oho! — " + u.chapter;
  $("#lang").textContent = u.lang;
  $("#lang").setAttribute("aria-label",u.switchLang);
  input.placeholder = u.search;
  input.setAttribute("aria-label",u.search);
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = u[el.dataset.i18n]);
  document.querySelectorAll("[data-id], #choices [data-go]").forEach(el => {
    const item = byId[el.dataset.id || el.dataset.go], active = item === t;
    el.setAttribute("aria-pressed",String(active));
    el.setAttribute("aria-label",item.title[lang]);
    el.classList.toggle(el.dataset.id ? "plan__part--active" : "choice--active",active);
    if (el.dataset.go) el.textContent = shortName(item);
  });
  const names = lang === "ko" ? [t.hanja,...t.aliases.ko] : [t.title.ko,t.hanja,...t.aliases.ko];
  const subtitle = lang === "ko" ? t.title.en : t.title.en.split(" (")[1].slice(0,-1);
  card.innerHTML = `
    <div class="card__head"><img src="favicon.svg" width="36" height="36" alt="">
      ${esc(shortName(t))} <span class="card__name" lang="en">${esc(subtitle)}</span></div>
    <h2 class="card__question">${esc(t.question[lang])}</h2>
    <p class="card__answer">${esc(t.summary[lang])}</p>
    <dl class="card__spot"><dt class="card__label">${u.spot}</dt>
      <dd class="card__value">${esc(t.howToSpot[lang])}</dd></dl>
    <details><summary class="card__toggle">${u.more}</summary>
      <dl><dt class="card__label">${u.names}</dt><dd class="card__value" lang="ko">${esc(names.join(" · "))}</dd>
      <dt class="card__label">${u.related}</dt>
      <dd class="card__value">${t.relations.filter(r => byId[r.target]).map(r =>
        `<button class="card__link" data-go="${esc(r.target)}">${esc(byId[r.target].title[lang])}</button>`).join(" · ")}</dd>
      <dt class="card__label">${u.sources}</dt>
      <dd class="card__value">${t.sources.map(s =>
        /^https:\/\//.test(s.url) ? `<a class="card__link" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s[lang])} ↗</a>` : esc(s[lang])).join("<br>")}</dd></dl>
    </details>`;
}
const visited = new Set();
function show(id) {
  visited.add(id);
  $("#done").hidden = visited.size < TERMS.length;
  current = byId[id];
  results.hidden = true;
  render();
}
function normalize(s) {
  return s.toLowerCase().replace(/\s+/g,"");
}
function search() {
  const q = normalize(input.value);
  results.hidden = !q;
  if (!q) return;
  const hits = TERMS.filter(t => [t.title.ko,t.title.en,t.hanja,...t.aliases.ko,...t.aliases.en,
    t.keywords,t.question.ko,t.question.en,t.howToSpot.ko,t.howToSpot.en].some(s => normalize(s).includes(q)));
  results.innerHTML = hits.length ? hits.map(t =>
    `<button class="search__result" data-go="${esc(t.id)}">${esc(t.title[lang])}</button>`).join("") : esc(UI[lang].none);
}
document.addEventListener("click",e => {
  const el = e.target.closest("[data-go],[data-id]");
  if (el) {
    const moveFocus = results.contains(el) || card.contains(el);
    show(el.dataset.go || el.dataset.id);
    if (moveFocus) card.focus();
  } else if (!e.target.closest("#search,#lang")) results.hidden = true;
});
document.addEventListener("keydown",e => {
  if (e.isComposing) return;
  if (e.key === "Escape" && !results.hidden) {
    e.preventDefault();
    input.focus();
    results.hidden = true;
  }
  const part = e.target.closest("[data-id]");
  if (part && ["Enter"," "].includes(e.key)) {
    e.preventDefault();
    show(part.dataset.id);
  }
  if (e.target === input && !results.hidden && ["ArrowDown","Enter"].includes(e.key)) {
    e.preventDefault();
    const first = results.querySelector("button");
    if (e.key === "Enter") first?.click();
    else first?.focus();
  }
});
document.addEventListener("focusin",e => {
  if (!e.target.closest("#search,#results,#lang")) results.hidden = true;
});
input.addEventListener("input",search);
input.addEventListener("focus",search);
input.addEventListener("click",search);
$("#lang").addEventListener("click",() => {
  lang = lang === "ko" ? "en" : "ko";
  render();
  if (!results.hidden) search();
});
show("term-chi");
