"use strict";
const $ = (s) => document.querySelector(s),
  E = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  I = (k) => icons[k] || "",
  B = (a, l, c = "", title = "") =>
    `<button data-act="${a}" class="${c}" ${title ? 'aria-label="' + E(title) + '" title="' + E(title) + '"' : ""}>${l}</button>`,
  icon = (a, k, t) => B(a, I(k), "square", t);
const groups = {
    faiths: ["Buddhism", "Christianity", "Hinduism", "Islam", "Judaism"],
    countries:
      "Algeria Egypt Indonesia Iraq Morocco Pakistan Sudan Syria Turkey Yemen".split(
        " ",
      ),
  },
  data = {
    faiths: [...(window.faith || []), ...collections, ...window.faithDepth,...(window.studies?.faiths || [])],
    countries: [...country,...(window.countryDepth || []),...(window.studies?.countries || [])],
  },
  original = [
    "बौद्ध धर्म",
    "المسيحية",
    "हिन्दू धर्म",
    "الإسلام",
    "יהדות",
    "الجزائر",
    "مصر",
    "Indonesia",
    "العراق",
    "المغرب",
    "پاکستان",
    "السودان",
    "سوريا",
    "Türkiye",
    "اليمن",
  ],
  names = Object.fromEntries(
    Object.values(groups)
      .flat()
      .map((s, i) => [s, original[i]]),
  );
const dots = [
    "#20887c",
    "#b27c3b",
    "#786aa3",
    "#ae5960",
    "#5783af",
    "#838644",
    "#4d8c94",
    "#af6853",
    "#985e88",
    "#597e51",
  ],
  dot = (i) => `<span class="dot" style="--dot:${dots[i]}"></span>`;
const modes = ["All answers", "All recorded", "With gaps", "Gaps only"],
  views = ["Table", "Matrix", "Readings", "Map"],
  d = $("dialog"),
  defaults = (g) => ({
    v: 1,
    g,
    s:
      g === "faiths"
        ? ["Christianity", "Islam", "Judaism"]
        : ["Egypt", "Iraq", "Yemen"],
    topic: "All topics",
    filter: g === "countries" ? 1 : 0,
    view: 0,
    pivot: false,
    q: -1,
    page: 0, term: "",
  });
let state,
  rows,
  shown,
  timer,
  historyBack = [],
  forward = [],
  exportRows;
function read() {
  let x;
  try {
    if (location.hash.length < 3500)
      x = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  } catch {}
  if (x && typeof x === "object") {
    x.page=Number.isSafeInteger(x.page)&&x.page>=0&&x.page<100?x.page:0;
    x.term=typeof x.term==="string"?x.term.slice(0,100):"";
  }
  let parts = location.pathname.split("/").filter(Boolean),
    g = Object.hasOwn(groups, parts[0]) ? parts[0] : "faiths";
  if (
    x &&
    x.v === 1 &&
    typeof x.g === "string" &&
    Object.hasOwn(groups, x.g) &&
    Array.isArray(x.s) &&
    x.s.length > 0 &&
    x.s.length <= 10 &&
    x.s.every((s) => groups[x.g].includes(s)) &&
    new Set(x.s).size === x.s.length &&
    Number.isInteger(x.view) &&
    views[x.view] &&
    (x.view !== 2 || x.g === "faiths") &&
    Number.isInteger(x.filter) &&
    modes[x.filter] &&
    typeof x.pivot === "boolean" &&
    Number.isInteger(x.q) &&
    x.q >= -1 &&
    x.q < data[x.g].length &&
    ["All topics", ...data[x.g].flatMap((q) => [q.topic,q.section]).filter(Boolean)].includes(x.topic)
  )
    return Object.fromEntries(Object.keys(defaults(x.g)).map((k) => [k, x[k]]));
  let z = defaults(g),
    pair = parts
      .slice(1)
      .map((s) => groups[g].find((n) => n.toLowerCase() === s));
  if (pair.length === 2 && pair.every(Boolean) && pair[0] !== pair[1])
    z.s = pair;
  if (parts[0] === "faiths" && parts[1] === "all") z.s = groups.faiths.slice();
  if (parts[0] === "countries" && parts[1] === "all") z.s = groups.countries.slice();
  return z;
}
function url(x) {
  return location.origin + "/#" + encodeURIComponent(JSON.stringify(x));
}
function note(t) {
  $("#status").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#status").textContent = ""), 2800);
}
function change(p, track = true) {
  if (track) {
    historyBack.push(state);
    forward = [];
  }
  const resetPage = ["term","q","topic","s","filter"].some(key => key in p);
  state = { ...state, page:resetPage ? 0 : state.page, ...p };
  if (p.s && !data[state.g].some(a => (!a.section || state.s.every(n => a.answers[n])) && (state.topic === "All topics" || state.topic === a.topic || state.topic === a.section) && (state.q < 0 || data[state.g][state.q] === a)))
    state = {...state, q:-1, topic:"All topics"};
  history.replaceState(null, "", url(state));
  render();
  note(shown.length + (shown.length===1?" question · ":" questions · ") + state.s.join(", "));
}
function wheel(logo = false) {
  let repeat = (n, fn) =>
    Array.from(
      { length: n },
      (_, i) => `<g transform="rotate(${(360 * i) / n})">${fn(i)}</g>`,
    ).join("");
  if (logo)
    return `<svg width="40" height="40" viewBox="-23 -23 46 46" fill="none" stroke="var(--teal)" stroke-width="1.55" aria-hidden="true">${repeat(8, () => '<ellipse cy="-8" ry="12.5" rx="6.1"/>')}</svg>`;
  return `<svg class="art" aria-hidden="true" viewBox="-290 -124 560 248" fill="none" stroke="currentColor" stroke-width=".65"><g transform="translate(37 3)"><g opacity=".5">${[25, 76, 79, 99, 112, 119, 137, 165, 205].map((r) => '<circle r="' + r + '"/>').join("")}${repeat(120, (i) => '<path d="M0 -112V-' + (i % 5 ? 116 : 124) + '"/>')}${repeat(24, (i) => '<path d="M0 -25V-230" opacity=".38"/><ellipse cy="-47" ry="52" rx="23"/>')}</g>${repeat(8, () => '<circle cy="-51" r="61" opacity=".72"/><circle cy="-112" r="2.5" fill="var(--teal)"/>')}<path d="M-345 0H255M-237 87L231 -85" stroke="var(--gold)"/><g fill="var(--gold)" stroke="none"><circle r="5"/><circle cx="-155" cy="57" r="4"/><circle cx="105" cy="-39" r="4"/></g></g></svg>`;
}
function select(id, arr, val, sections = [], eligible = []) {
  if (sections.length) {
    const option = (t, label=t) => `<option value="${arr.indexOf(t)}" ${t===val ? "selected" : ""}>${E(label)}</option>`;
    return `<select aria-label="Topic" id="Topic">${option(arr[0])}<optgroup label="Themes">${sections.map(t=>option(t,t+" · "+eligible.filter(a=>a.section===t).length)).join("")}</optgroup><optgroup label="Individual topics">${arr.slice(1+sections.length).sort().map(t=>option(t)).join("")}</optgroup></select>`;
  }
  return `<select aria-label="${id}" id="${id}">${arr.map((a, i) => `<option value="${i}" ${a === val ? "selected" : ""}>${E(a)}</option>`).join("")}</select>`;
}
function records(a) {
  return a ? [a, ...(a.more || [])] : [];
}
function render() {
  let { g, s, topic, filter, view, pivot, q } = state;
  rows = data[g];
  const eligible = rows.filter(a => !a.section || s.every(n => a.answers[n]));
  const sharedCount = (group, names) => data[group].filter(row => names.every(name => row.answers[name])).length.toLocaleString("en");
  const sections = [...new Set(eligible.map(a => a.section).filter(Boolean))];
  let topics = ["All topics", ...sections, ...new Set(eligible.map((x) => x.topic))];
  shown = comparison.select(rows, state);
  const words=(state.term||"").toLowerCase().trim().split(/\s+/).filter(Boolean);
  if(words.length) shown=shown.filter(a=>{
    const hay=[a.question,a.section,a.topic,a.study,...s.map(n=>a.answers[n]?.source)].join(" ").toLowerCase();
    return words.every(w=>hay.includes(w));
  });
  let available = shown.length;
  if (view === 2) shown = shown.filter(reading);
  const pageSize=25, pages=Math.max(1,Math.ceil(shown.length/pageSize));
  const page=Math.min(state.page||0,pages-1),offset=page*pageSize;
  const visible=view>=2?shown:shown.slice(offset,offset+pageSize);
  const paging=view>=2?"":`<div class="paging"><span aria-live="polite">${visible.length ? (offset+1)+"–"+(offset+visible.length)+" of " : ""}${shown.length.toLocaleString("en")} questions</span>
  ${pages<=1?"":`<button type="button" id="prevRows" ${page===0?"disabled":""}>Previous</button><select id="pageRows" aria-label="Page">${Array.from({length:pages},(_,i)=>`<option value="${i}" ${i===page?"selected":""}>Page ${i+1}</option>`).join("")}</select><button type="button" id="nextRows" ${page+1===pages?"disabled":""}>Next</button>`}</div>`;
  let missing = shown.reduce(
      (v, a) => v + s.filter((n) => !a.answers[n]).length,
      0,
    ),
    total = shown.length * s.length;
  let nav = `<a href="/faiths/" class="${g === "faiths" ? "active" : ""}">Faiths</a><a href="/countries/" class="${g === "countries" ? "active" : ""}">Countries</a><a href="/what-if/">What if?</a><a href="/comparisons/">Examples</a>${B("explore", "Explore " + I("chevron-down"))}`;
  $("header").innerHTML =
    `<div class="wrap"><a href="/" class="brand">${wheel(true)}Compare <small>islam.museum</small></a><nav>${nav}</nav><div class="flex">${icon("theme", document.documentElement.classList.contains("dark") ? "sun" : "moon", "Switch theme")}${B("export", I("download") + "Export", "action")}${B("explore", I("menu"), "mobile square", "Menu")}</div></div>`;
  let sub = (n, i) => dot(i) + E(n) + (n===names[n]?"":" <bdi>" + E(names[n]) + "</bdi>"),
    question = (a) => `<small>${E(a.topic)}</small>${E(a.question)}`;
  function passage(r) {
    if (!r.focus) return E(r.text);
    const match=new RegExp("\\b"+r.focus+"\\b","i").exec(r.text);
    const text=match?E(r.text.slice(0,match.index))+"<mark>"+E(match[0])+"</mark>"+E(r.text.slice(match.index+match[0].length)):E(r.text);
    return text+'<small class="verse">'+E(r.loc)+'</small>';
  }
  function chart(a, r) {
    if (view || !(a.indicator || Number.isFinite(r?.value)) || !r || s.length < 2) return "";
    const values = s.map(n => a.answers[n].value);
    const max = Math.max(...values);
    if (max <= 0 || Math.min(...values) < 0) return "";
    return `<span class="scale" aria-hidden="true"><span style="width:${100*r.value/max}%"></span></span>`;
  }
  let cell = (a, n, i) => {
    let r = a.answers[n],
      hidden = filter === 3 && r;
    return (
      '<td class="' +
      (view && r && !hidden ? "filled" : "") +
      '">' +
      (hidden
        ? ""
        : B(
            "cell:" + a.i + ":" + i,
            `${!view && !pivot ? '<span class="mobile">' + dot(i) + n + " </span>" : ""}${!r ? "Not recorded yet" : view ? "✓ Recorded" : passage(r) + chart(a,r) + (r.more?.length ? ' <span class="text">+' + r.more.length + " more</span>" : "")}${!view ? I("arrow-up-right") : ""}`,
            r ? "" : "gap",
            "",
          )) +
      "</td>"
    );
  };
  let head = pivot ? visible.map(question) : s.map(sub),
    body = pivot
      ? s.map((n, i) => [sub(n, i), visible.map((a) => cell(a, n, i))])
      : visible.map((a) => [question(a), s.map((n, i) => cell(a, n, i))]);
  $("main").innerHTML =
    `<section class="intro">${wheel()}<div class="eyebrow">Comparison workspace</div><h1>Compare ${B("group", g + I("chevron-down"))}</h1><div class="subjects">${s.map((n, i) => '<span class="chip">' + B("edit:" + i, dot(i) + n, "", "Arrange " + n) + (s.length > 1 ? iconRemove(i, n) : "") + "</span>").join("")}${s.length < groups[g].length ? B("add", I("plus") + "Add " + (g === "faiths" ? "faith" : "country"), "add") : ""}</div></section>
 <div class="flex exampleLinks"><button type="button" class="outline" data-share>Share this comparison</button>${B("examples","Browse examples","outline")}<a href="/comparisons/">15,248 comparisons</a><a href="/what-if/">10,000 what-ifs</a>${shown.length ? B("md", I("download")+"Markdown", "outline") : ""}</div>
 ${g === "countries" ? `<div class="flex exampleLinks"><a href="/countries/all/">All ten countries · ${sharedCount("countries",groups.countries)} shared questions</a>
 <a href="${url({...state,page:0,term:"",topic:"World Heritage",filter:1,view:0,q:-1,pivot:false})}">World Heritage</a>
 <a href="${url({...state,page:0,term:"",topic:"Museum histories",filter:1,view:0,q:-1,pivot:false})}">Museum histories</a>
 <a href="${url({...state,page:0,term:"",topic:"Population and age",filter:1,view:0,q:-1,pivot:false})}">Population and age</a>
 <a href="${url({...state,page:0,term:"",topic:"Settlements and distances",filter:1,view:0,q:-1,pivot:false})}">Settlements and distances</a>
 <a href="/about/">Sources and methods</a></div>` : `<div class="flex exampleLinks exploreFaith"><strong>Explore</strong>
 <a href="/faiths/all/">All five faiths · ${sharedCount("faiths",groups.faiths)} questions</a>
 <a href="${url({...state,page:0,term:"",topic:"Festivals and observances",filter:1,view:0,q:-1,pivot:false})}">Festivals and observances</a>
 <a href="${url({...state,page:0,term:"",topic:"Places in religious history",filter:1,view:0,q:-1,pivot:false})}">Places in religious history</a>
 <a href="/faiths/christianity/judaism/">Judaism &amp; Christianity · ${sharedCount("faiths",["Christianity","Judaism"])} questions</a>
 <a href="/faiths/buddhism/hinduism/">Buddhism &amp; Hinduism · ${sharedCount("faiths",["Buddhism","Hinduism"])} questions</a></div>`}
 <div class="questionFinder"><form id="questionSearch"><input type="search" maxlength="100" id="query" aria-label="Search questions" placeholder="Search questions, topics or sources" value="${E(state.term||"")}"><button class="action">Search</button>${state.term?'<button type="button" id="clearSearch">Clear</button>':""}</form>${paging}</div>
 <div class="bar"><div class="flex">${select("Topic", topics, topic, sections, eligible)}${select("Filter", modes, modes[filter])}<span class="count">${total - missing}/${total} recorded</span></div><div class="tools">${B("table", I("table-2") + "Table", view ? "" : "on")}${B("matrix", I("grid-3x3") + "Matrix", view === 1 ? "on" : "")}${g === "faiths" ? B("reading", I("book-open") + "Readings", view === 2 ? "on" : "") : B("map", I("map-pin") + "Map", view === 3 ? "on" : "")}<span class="divider"></span>${B("pivot", I("repeat-2") + "Pivot", pivot ? "on" : "")}<span class="divider"></span>${icon("undo", "undo-2", "Undo")}${icon("redo", "redo-2", "Redo")}${icon("save", "bookmark", "Save or open comparison")}<button id="focusTable" class="outline" type="button">Expand table</button></div></div>
 ${q >= 0 ? B("all", "Show all questions", "outline") : ""}
 ${view === 2 ? '<p class="notice">Editorial comparisons for ' + shown.length + " of " + available + " questions. Select a subject to check its source. These examples do not describe every community.</p>" : view === 1 ? '<p class="notice">The matrix shows which questions have evidence. Select a mark to read the record.</p>' : ""}
 ${!view && visible.some(a=>a.indicator || a.study && Number.isFinite(a.answers[s[0]]?.value)) ? '<p class="metricNote">Each measure uses one year across all ten countries. Figures may be estimates. Bars compare the selected countries within each question.</p>' : ""}
 ${visible.some(a=>a.study?.startsWith("geonames-"))?'<p class="metricNote">GeoNames · These figures describe listed settlements. Population dates vary. Distances are straight lines between coordinates. <a href="/about/#settlements">Method and limits</a></p>':""}
 ${visible.some(a=>a.study?.startsWith("reading-"))?'<p class="metricNote">Close reading · Compare the highlighted words in context. These are selected English passages, and the same word can have different meanings. <a href="/about/">Editions and method</a></p>':""}
 <div id="grid" tabindex="0" role="region" aria-label="Comparison table" class="scroller">${!shown.length ? '<div style="padding:30px">No results for this selection. ' + B("all", "Clear filters", "text") + "</div>" : view === 3 ? mapped() : view === 2 ? shown.map(reading).join("") : `<table class="${view ? "matrix" : ""} ${pivot ? "pivot" : ""}" style="min-width:${(head.length + 1) * (view ? 175 : 224)}px"><thead><tr><th><span class="kicker">${pivot ? "Subject" : "Question"} · ${body.length}</span></th>${head.map((h) => '<th scope="col">' + h + "</th>").join("")}</tr></thead><tbody>${body.map(([h, c]) => '<tr><th scope="row">' + h + "</th>" + c.join("") + "</tr>").join("")}</tbody></table>`}</div>
 <p id="sourcesizes"> <a href="/coverage/">Check coverage</a></p>
 ${g==="faiths" ? "<p>Each example describes a particular community or passage. Traditions can share texts, including the Hebrew Bible in Jewish and Christian readings.</p>" : ""}
 <div class="summary"><span>${total - missing} of ${total} answers recorded · ${missing} gaps in this selection.</span> <a href="/coverage/">Coverage</a><a href="/comparisons/">15,248 comparisons</a><a href="/scenarios/">10,000 what-if scenarios</a><span>Snapshot · 27 Dec 2026</span></div><div class="print"></div>`;
  $("footer").innerHTML =
    '<span>Built by AI agents · No human review yet</span><div class="flex"><a href="/about/">About</a><a href="/engineering/">Engineering</a><a href="/api/">API & MCP</a><a href="/data/">Data</a></div>';
  const focus = $("#focusTable");
  focus.onclick = () => setFocusMode(!document.body.classList.contains("tableFocus"));
  setFocusMode(document.body.classList.contains("tableFocus"));
  const sizing=$("#sourcesizes")
  fetch("/coverage/audit.json").then(r=>r.json()).then(items=>{
   sizing.prepend(s.map(n=>n+" · "+eligible.filter(a=>a.answers[n]).length+" answers · "+items.find(x=>x.museum===n.toLowerCase()).counts.records.toLocaleString("en")+" museum records").join(" / ")+". ")
  }).catch(()=>{})
  $("#questionSearch").onsubmit=e=>{
    e.preventDefault();
    change({term:$("#query").value.trim(),q:-1,topic:"All topics",view:0});
    $("#query").focus();
  };
  if($("#clearSearch"))$("#clearSearch").onclick=()=>change({term:"",q:-1});
  if($("#pageRows")){
    const navigate=(i,id)=>{change({page:i});$(id)?.focus({preventScroll:true});};
    $("#prevRows").onclick=()=>navigate(page-1,"#prevRows");
    $("#nextRows").onclick=()=>navigate(page+1,"#nextRows");
    $("#pageRows").onchange=e=>navigate(+e.target.value,"#pageRows");
  }
  $("#Topic").onchange = (e) =>
    change({ topic: topics[e.target.value], term:"",q: -1 });
  $("#Filter").onchange = (e) => change({ filter: +e.target.value });
  $("[data-act=undo]").disabled = !historyBack.length;
  $("[data-act=redo]").disabled = !forward.length;
}
const desktop = matchMedia("(min-width: 1001px)");
function setFocusMode(enabled) {
  const active = enabled && desktop.matches;
  document.body.classList.toggle("tableFocus", active);
  $("header").inert = $("footer").inert = active;
  $("#focusTable").textContent = active ? "Exit expanded view" : "Expand table";
}
desktop.addEventListener("change", () => setFocusMode(false));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !d.open && document.body.classList.contains("tableFocus")) {
    setFocusMode(false);
    $("#focusTable").focus();
  }
});
function iconRemove(i, n) {
  return B("remove:" + i, I("x"), "", "Remove " + n);
}
function modal(title, body) {
  d.innerHTML =
    '<div class="flex spread"><h2 id="dt">' +
    E(title) +
    "</h2>" +
    icon("close", "x", "Close") +
    "</div>" +
    body;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
const row = (a, t) => B(a, E(t) + I("arrow-right"), "row");
function source(a) {
  return (
    "<h3>" +
    E(a.text) +
    "</h3><p>" +
    E((a.names || []).join(" · ")) +
    "</p><p>" +
    E(a.source) +
    "<br>" +
    E(a.loc) +
    "</p><p>" +
    (a.references || []).map(ref => /^https:\/\/www\.geonames\.org\/\d+\/$/.test(ref)
      ? '<a target="_blank" rel="noreferrer" href="' + E(ref) + '">GeoNames ' + ref.split("/")[3] + '</a>'
      : E(ref)).join(" · ") + "</p><p>"+E(credit(a)) +
    '</p><a target="_blank" rel="noreferrer" href="' +
    E(a.url) +
    '">Open source ' +
    I("arrow-up-right") +
    "</a>"
  );
}
function inspect(j, i) {
  let n = state.s[i],
    a = rows[j],
    r = a.answers[n];
  modal(
    n,
    "<small>" +
      E(a.topic) +
      "</small><p>" +
      E(a.question) +
      "</p>" +
      (r
        ? records(r).map(source).join("<hr>")
        : "<p>Not recorded yet. This selection lacks a sourced answer. It cannot tell us whether the practice or object exists.</p>") +
      "<details><summary>Why do I see this?</summary><p>" +
      (r?.pin
        ? "Up to four examples from this museum, selected by record type and file order. A collection can include places and objects beyond its borders."
        : "This question is applied to every selected subject. Examples describe specific communities or practices. They do not speak for everyone.") +
      "</p></details>" +
      row("focus:" + j, "Compare this question") +
      row("one:" + j + ":" + i, "Export this cell"),
  );
}
function saved() {
  return JSON.parse(localStorage.comparisons || "[]");
}
function saving() {
  modal(
    "My comparisons",
    '<label>Name<input id="name" maxlength="80" value="' +
      E(state.s.join(", ")) +
      '"></label><label>Notes<textarea id="notes" maxlength="1500"></textarea></label>' +
      B("store", "Save on this device", "action") +
      "<p>Saved here in this browser. Shared links omit your notes.</p>" +
      saved()
        .map(
          (z, i) =>
            '<div class="flex">' +
            row("open:" + i, z.name) +
            (z.state.g === state.g
              ? icon("combine:" + i, "plus", "Combine subjects")
              : "") +
            icon("delete:" + i, "x", "Delete " + z.name) +
            "</div><p>" +
            E(z.notes) +
            "</p>",
        )
        .join(""),
  );
}
function menu() {
  modal(
    "Explore",
    [
      ["faiths", "Faiths"],
      ["countries", "Countries"],
      ["questions", "Questions"],
      ["shared", "Shared practices"],
      ["what-if", "What if?"],
      ["comparisons","15,248 comparisons"],["scenarios","10,000 what-if scenarios"],["api", "API and MCP"],
      ["tours", "Guided comparisons"],
      ["coverage", "Coverage"],
      ["about", "About"],
      ["engineering", "Engineering"],
      ["data", "Open data"],
    ]
      .map(
        ([k, l]) =>
          '<a class="row" href="/' + k + '/">' + l + I("arrow-right") + "</a>",
      )
      .join(""),
  );
}
function credit(t){return (t.credits||[]).map(c=>[c.credit||c.source,c.terms].join(" · ")).join(" | ")||(t.pin?"islam.museum · CC BY-SA 4.0":"Compare · CC BY-SA 4.0")}
function pairs(rs, ns, gaps = false) {
  return rs.flatMap((a) =>
    ns.flatMap((n) => {
      let r = a.answers[n];
      return gaps && r
        ? []
        : (r ? records(r) : [{}]).map((t) => ({
            Subject: n,
            Comparison:
              state.g === "faiths" && !a.study && readings[a.topic] && ns.length > 1
                ? readings[a.topic][0] +
                  " · " +
                  readings[a.topic][1] +
                  " · " +
                  readings[a.topic][2][groups.faiths.indexOf(n)]
                : "",
            Topic: a.topic,
            Question: a.question,
            Answer: t.text || "Not recorded yet",
            Source: t.source || "",
            Locator: t.loc || "",
            URL: t.url || "",
            Revision: t.pin || "",
            References: (t.references || []).join(" | "),
            Credit: t.pin || t.credits
              ? credit(t)
              : "Compare · CC BY-SA 4.0 · sources retain their rights",
            Snapshot: "2026-12-27",
            Review: "AI agents · no human review",
            Coordinates: t.geo ? JSON.stringify(t.geo) : "",
            Selection: JSON.stringify(state),
          }));
    }),
  );
}
function exportsMenu(j, i) {
  exportRows =
    j === undefined
      ? pairs(shown, state.s, state.filter === 3)
      : pairs([rows[j]], [state.s[i]]);
  modal(
    "Export " + (j === undefined ? "comparison" : "cell"),
    (j === undefined
      ? "<p>" +
        exportRows.length +
        " rows including examples and gaps. Citations travel with each record.</p>" +
        row("copy", "Copy comparison link") +
        row("file:recipe", "Recipe · JSON") +
        row("full", "Select whole analysis")
      : "") +
      (exportRows.length
        ? [
            "CSV",
            "TSV",
            "XLSX",
            "JSON",
            "Markdown",
            "HTML",
            "BibTeX",
            "RIS",
            "CSL-JSON",
            "Print or save PDF",
            "GeoJSON",
            "JSON-LD",
            "Link · QR code",
            "Slides · PPTX",
            "GraphML",
            "Python notebook",
            "Parquet",
            "Evidence sheet · SVG",
            "PNG · 1×",
            "PNG · 2×",
            "PNG · 3×",
            "PNG · 4×",
          ]
            .map((l, i) => row("file:" + i, l))
            .join("")
        : ""),
  );
}
function download(content, ext, type = "text/plain") {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = "compare." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function clean(v) {
  return /^[\s]*[+@=-]/.test(v) ? "'" + v : v;
}
async function file(id) {
  let r = exportRows;
  if (id === "recipe")
    return download(JSON.stringify(state, null, 2), "recipe.json");
  let keys = Object.keys(r[0]),
    lines = [keys, ...r.map((x) => Object.values(x).map(clean))],
    refs = r.filter((x) => x.URL),
    title = "Compare · " + state.s.join(" / "),
    text = [
      title,
      "AI agents · no human review · 2026-12-27",
      JSON.stringify(state),
      ...r.map((x) =>
        [
          x.Subject + " · " + x.Question,
          x.Answer,
          x.Comparison,
          x.Source,
          x.Locator,
          x.URL,
          x.Revision,
          x.References,
          x.Credit,
        ]
          .filter(Boolean)
          .join("\n"),
      ),
    ].join("\n\n");
  if (+id >= 10) return extra(id, r, title);
  if (+id < 2)
    return download(
      "\uFEFF" +
        lines
          .map((l) =>
            l
              .map((v) => '"' + v.replaceAll('"', '""') + '"')
              .join(+id ? "\t" : ","),
          )
          .join("\r\n"),
      +id ? "tsv" : "csv",
    );
  if (id === "2") {
    if (!window.ExcelJS)
      await new Promise((ok, err) => {
        let el = document.createElement("script");
        el.src = "/assets/exceljs.min.js";
        el.onload = ok;
        el.onerror = err;
        document.head.append(el);
      });
    let w = new ExcelJS.Workbook();
    for (let [name, arr] of Object.entries({
      Data: lines,
      Sources: [
        keys.slice(5, 11),
        ...lines.slice(1).map((l) => l.slice(5, 11)),
      ],
      Coverage: [
        ["Subject", "Question", "Evidence"],
        ...r.map((x) => [
          x.Subject,
          x.Question,
          x.Source ? "Recorded" : "Not recorded yet",
        ]),
      ],
      Notes: [
        [title],
        ["AI agents · no human review"],
        [JSON.stringify(state)],
        ["Gaps reflect this selection only."],
      ],
    })) {
      let sh = w.addWorksheet(name);
      sh.addRows(arr);
      sh.columns.forEach(
        (c, i) => (c.width = name === "Notes" ? 80 : i < 2 ? 26 : 52),
      );
      sh.eachRow((row, i) => {
        row.height = i === 1 ? 30 : 90;
        row.alignment = { wrapText: true, vertical: "top" };
        if (i === 1) {
          row.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF00685F" },
          };
          row.font = { bold: true, color: { argb: "FFFFFFFF" } };
        }
      });
    }
    return download(
      await w.xlsx.writeBuffer(),
      "xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  }
  if (id === "3") return download(JSON.stringify(r, null, 2), "json");
  if (id === "4") return download(["# "+title,location.href,"AI-built · No human review",...r.map(x=>["## "+x.Subject+" · "+x.Question,x.Answer,x.Comparison,x.Source,x.Locator,x.URL,x.Revision,x.References,x.Credit].filter(Boolean).join("\n\n"))].join("\n\n"), "md","text/markdown");
  let html =
    '<meta charset="utf-8"><title>' +
    E(title) +
    "</title><style>body{max-width:850px;margin:5% auto;font:17px/1.5 Georgia;color:#172f32;overflow-wrap:anywhere}article{break-inside:avoid;border-top:1px solid #999;padding:16px 0}a{color:#00685f}</style><h1>" +
    E(title) +
    "</h1><p>AI agents · no human review · 27 Dec 2026</p>" +
    E(JSON.stringify(state)) +
    r
      .map(
        (x) =>
          "<article><b>" +
          E(x.Subject + " · " + x.Question) +
          "</b><p>" +
          E([x.Answer, x.Comparison].filter(Boolean).join(" · ")) +
          '</p><a href="' +
          E(x.URL) +
          '">' +
          E(x.Source) +
          "</a> " +
          E(x.Locator + " " + x.References) +
          "<br><small>" +
          E(x.Credit + " " + x.Revision) +
          "</small></article>",
      )
      .join("");
  if (id === "5") return download(html, "html", "text/html");
  if (id === "6")
    return download(
      refs
        .map(
          (x, i) =>
            "@misc{record" +
            i +
            ", title={" +
            x.Source.replace(/[{}]/g, "") +
            "}, url={" +
            x.URL +
            "}, note={" +
            x.Locator.replace(/[{}]/g, "") +
            " · " +
            x.Review +
            "}}",
        )
        .join("\n"),
      "bib",
    );
  if (id === "7")
    return download(
      refs
        .map(
          (x) =>
            "TY  - ELEC\nTI  - " +
            x.Source +
            "\nUR  - " +
            x.URL +
            "\nN1  - " +
            x.Locator +
            " · " +
            x.Review +
            "\nER  - \n",
        )
        .join("\n"),
      "ris",
    );
  if (id === "8")
    return download(
      JSON.stringify(
        refs.map((x, i) => ({
          id: String(i),
          type: "webpage",
          title: x.Source,
          URL: x.URL,
          note: x.Locator + " · " + x.Review,
        })),
        null,
        2,
      ),
      "csl.json",
    );
  let w = window.open("", "_blank");
  if (w) {
    w.document.write(html);
    w.document.close();
    w.print();
  } else note("Allow a print window or export HTML");
}
document.addEventListener("click", async (e) => {
  let b = e.target.closest("[data-act]");
  if (!b) return;
  let [a, x, y] = b.dataset.act.split(":"),
    i = Number(x),
    { g, s } = state,
    ns = s.slice(),
    other = groups[g].filter((n) => !s.includes(n));
  if (a === "file") {
    b.disabled = true;
    try {
      await file(x);
    } catch (error) {
      b.textContent = "Export failed. Try a smaller selection.";
      console.error(error);
    } finally {
      b.disabled = false;
    }
    return;
  }
  if (a === "copy") {
    await navigator.clipboard.writeText(url(state));
    b.textContent = "Link copied";
    return;
  }
  if (a === "full") {
    exportRows = pairs(rows, s);
    d.querySelector("p").textContent =
      exportRows.length + " rows across all questions, including gaps.";
    b.textContent = "Whole analysis selected · " + exportRows.length + " rows";
    return;
  }
  if (a === "store") {
    localStorage.comparisons = JSON.stringify([
      { name: $("#name").value, notes: $("#notes").value, state },
      ...saved(),
    ]);
    saving();
    return;
  }
  if (a === "delete") {
    localStorage.comparisons = JSON.stringify(
      saved().filter((_, k) => k !== i),
    );
    return saving();
  }
  d.close();
  switch (a) {
    case "theme":
      localStorage.theme = document.documentElement.classList.toggle("dark")
        ? "dark"
        : "light";
      render();
      break;
    case "explore":
      menu();
      break;
    case "group":
      modal(
        "Compare",
        row("g:faiths", "Faiths") + row("g:countries", "Countries"),
      );
      break;
    case "g":
      change(defaults(x));
      break;
    case "add":
      modal(
        "Add " + (g === "faiths" ? "a faith" : "a country"),
        other.map((n) => row("pick:" + n, n===names[n]?n:n + " · " + names[n])).join("") +
          row("every", "Add all"),
      );
      break;
    case "pick":
      change({ s: [...s, x] });
      break;
    case "every":
      change({ s: [...s, ...other] });
      break;
    case "edit":
      modal(
        s[i],
        (i ? row("left:" + i, "Move left") : "") +
          (i < s.length - 1 ? row("right:" + i, "Move right") : "") +
          (s.length > 1 ? row("remove:" + i, "Remove") : "") +
          other
            .map((n) => row("replace:" + i + ":" + n, "Replace with " + n))
            .join(""),
      );
      break;
    case "left":
    case "right":
      ns.splice(i, 1);
      ns.splice(i + (a === "left" ? -1 : 1), 0, s[i]);
      change({ s: ns });
      break;
    case "replace":
      ns[i] = y;
      change({ s: ns });
      break;
    case "remove":
      change({ s: s.filter((_, j) => j !== i) });
      break;
    case "matrix":
    case "table":
      change({ view: +(a === "matrix") });
      break;
    case "map":
      change({ view: 3, pivot: false });
      break;
    case "reading":
      change({ view: 2, pivot: false });
      break;
    case "pivot":
      change({ pivot: !state.pivot, view: state.view >= 2 ? 0 : state.view });
      break;
    case "undo":
      forward.push(state);
      change(historyBack.pop(), false);
      break;
    case "redo":
      historyBack.push(state);
      change(forward.pop(), false);
      break;
    case "cell":
      inspect(i, +y);
      break;
    case "all":
      change({ view: 0, topic: "All topics", q: -1, term:"",filter: 0 });
      break;
    case "focus":
      change({ q: i, view: 0, filter: 0 });
      break;
    case "save":
      saving();
      break;
    case "combine":
      modal(
        "Combine with " + saved()[i].name,
        ["union", "intersection", "difference"]
          .map((op) => {
            let set = comparison.combine(s, saved()[i].state.s, op);
            return set.length
              ? row("set:" + i + ":" + op, op + " · " + set.join(", "))
              : "<p>" + op + " · empty set</p>";
          })
          .join(""),
      );
      break;
    case "set":
      change({ s: comparison.combine(s, saved()[i].state.s, y) });
      break;
    case "open":
      location.href = url(saved()[i].state);
      break;
    case "examples":
      modal("Explore examples",'<div id="suggestions" role="status">Loading examples…</div>');
      fetch('/examples.json').then(r=>r.json()).then(data=>{
        const target=document.querySelector('#suggestions');
        if(target)target.innerHTML=Object.entries(data).map(([kind,examples])=>'<h2>'+(kind==='scenario'?'What if?':'Compare')+'</h2><ol>'+examples.map(x=>'<li><a href="/'+kind+'s/'+x.id+'/">'+E(x.title)+'</a></li>').join('')+'</ol>').join('');
      }).catch(()=>{const target=document.querySelector('#suggestions');if(target)target.textContent="Could not load examples. Try the library links."});
      break;
    case "md":
      exportRows = pairs(shown, state.s, state.filter === 3);
      if (exportRows.length) file("4"); else note("No rows to download");
      break;
    case "export":
      exportsMenu();
      break;
    case "one":
      exportsMenu(i, +y);
      break;
  }
});
d.addEventListener("click", (e) => {
  if (e.target === d && e.clientX < d.getBoundingClientRect().left) d.close();
});
function start() {
  document.documentElement.classList.toggle(
    "dark",
    localStorage.theme === "dark",
  );
  state = read();
  render();
}
window.addEventListener("hashchange", start);
start();
function reading(a) {
  const { s, g } = state;
  if (
    g !== "faiths" ||
    a.study ||
    !Object.hasOwn(readings, a.topic) ||
    s.length < 2 ||
    !s.every((n) => a.answers[n])
  )
    return "";
  let [shared, facet, values] = readings[a.topic],
    by = new Map();
  s.forEach((n) => {
    let v = values[groups.faiths.indexOf(n)];
    if (!by.has(v)) by.set(v, []);
    by.get(v).push(n);
  });
  return (
    '<article class="finding"><small>' +
    E(a.topic) +
    "</small><h2>" +
    E(a.question) +
    "</h2><p><b>Shared in these examples</b> · " +
    E(shared) +
    "</p><p><b>" +
    E(facet) +
    "</b></p>" +
    [...by]
      .map(
        ([v, ns]) =>
          '<div class="result"><span>' +
          E(v) +
          "</span><span>" +
          ns
            .map((n) =>
              B(
                "cell:" + a.i + ":" + s.indexOf(n),
                dot(s.indexOf(n)) + n + I("arrow-up-right"),
                "outline",
              ),
            )
            .join(" ") +
          "</span></div>",
      )
      .join("") +
    "</article>"
  );
}
function mapped() {
  let points = shown.flatMap((a) =>
    state.s.flatMap((n, i) =>
      records(a.answers[n])
        .filter(
          (t) =>
            Array.isArray(t.geo) &&
            t.geo.length === 2 &&
            t.geo.every(Number.isFinite),
        )
        .map((t) => ({ a, i, t })),
    ),
  );
  if (!points.length)
    return '<p class="finding">No recorded coordinates in this selection. Try the Places topic in Countries.</p>';
  let marks = points
    .map(
      ({ t, i }, j) =>
        `<g><circle cx="${t.geo[1]}" cy="${-t.geo[0]}" r="1.7" fill="${dots[i]}" stroke="var(--paper)" stroke-width=".4"><title>${j + 1}. ${E(t.text)}</title></circle></g>`,
    )
    .join("");
  return `<article class="finding"><h2>Places in the records</h2><p>${points.length} examples with coordinates. Some positions are approximate. Overlapping points appear separately below.</p><svg role="img" aria-label="Locations of the examples listed below" viewBox="-28 -65 178 80" width="100%" style="background:var(--soft);border-radius:6px"><path d="${land}" fill="var(--paper)" stroke="var(--mut)" stroke-width=".15"/>${marks}</svg><p>Land outlines · Natural Earth via World Atlas</p>${points.map(({ a, i, t }) => '<div class="result">' + B("cell:" + a.i + ":" + i, dot(i) + E(t.text) + " " + I("arrow-up-right")) + "<span>" + state.s[i] + " · " + t.geo.map((v) => v.toFixed(2) + "°").join(", ") + "</span></div>").join("")}</article>`;
}
function library(src) {
  return new Promise((ok, err) => {
    let el = document.createElement("script");
    el.onload = ok;
    el.onerror = err;
    el.src = "/assets/" + src;
    document.head.append(el);
  });
}
async function extra(id, r, title) {
  if (id === "16") {
    if (!window.parquetWriteBuffer) await library("parquet.js");
    return download(
      parquetWriteBuffer({
        columnData: Object.keys(r[0]).map((name) => ({
          name,
          type: "STRING",
          data: r.map((x) => x[name]),
        })),
      }),
      "parquet",
      "application/octet-stream",
    );
  }
  if (+id >= 17) return pictures(r, title, +id - 17);
  if (id === "10")
    return download(
      JSON.stringify({
        type: "FeatureCollection",
        features: r.map((x) => ({
          type: "Feature",
          geometry: x.Coordinates
            ? {
                type: "Point",
                coordinates: JSON.parse(x.Coordinates).reverse(),
              }
            : null,
          properties: x,
        })),
      }),
      "geojson",
    );
  if (id === "11")
    return download(
      JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Dataset",
        name: title,
        description:
          "Examples from Compare · 27 Dec 2026 · AI agents · no human review",
        hasPart: r.map((x) => ({
          "@type": "CreativeWork",
          name: x.Subject + " · " + x.Question,
          text: x.Answer,
          citation: x.URL,
          description: JSON.stringify(x),
        })),
      }),
      "jsonld",
    );
  if (id === "12") {
    if (!window.QRCode) await library("qr.js");
    return download(
      await QRCode.toString(url(state), { type: "svg" }),
      "link.svg",
      "image/svg+xml",
    );
  }
  if (id === "13") {
    if (typeof PptxGenJS === "undefined") await library("pptxgen.bundle.js");
    const ppt = new PptxGenJS();
    ppt.layout = "LAYOUT_WIDE";
    ppt.title = title;
    for (let [i, x] of r.entries()) {
      let slide = ppt.addSlide();
      slide.background = { color: "F9F8F2" };
      let put = (text, y, h, size, color = "172F32") =>
        slide.addText(text, {
          x: 0.72,
          y,
          w: 11.8,
          h,
          margin: 0,
          fontFace: "Arial",
          fontSize: size,
          color,
          fit: "shrink",
          valign: "middle",
        });
      put(
        x.Subject +
          "    /    " +
          x.Topic +
          "    ·    " +
          (i + 1) +
          " of " +
          r.length,
        0.45,
        0.48,
        17,
        "00685F",
      );
      put(x.Question, 1.1, 1, 28);
      put(x.Answer, 2.25, 1.9, 25);
      put(x.Comparison, 4.2, 0.6, 15, "00685F");
      put(
        [x.Source, x.Locator, x.URL, x.Revision, x.Credit]
          .filter(Boolean)
          .join("  ·  "),
        5,
        1.15,
        12,
      );
      put(
        x.Snapshot + "   /   " + x.Review + "   /   " + x.Selection,
        6.48,
        0.55,
        10,
      );
    }
    return ppt.writeFile({ fileName: "compare.pptx" });
  }
  if (id === "14") {
    let nodes = r
      .map(
        (x, i) =>
          '<node id="a' +
          i +
          '"><data key="value">' +
          E(JSON.stringify(x)) +
          '</data></node><node id="s' +
          i +
          '"><data key="value">' +
          E(x.Subject) +
          '</data></node><edge source="s' +
          i +
          '" target="a' +
          i +
          '"/>',
      )
      .join("");
    return download(
      '<?xml version="1.0" encoding="UTF-8"?><graphml xmlns="http://graphml.graphdrawing.org/xmlns"><key id="value" for="node" attr.name="value" attr.type="string"/><graph edgedefault="directed">' +
        nodes +
        "</graph></graphml>",
      "graphml",
    );
  }
  if (id === "15")
    return download(
      JSON.stringify({
        nbformat: 4,
        nbformat_minor: 5,
        metadata: {},
        cells: [
          {
            id: "comparison",
            cell_type: "code",
            execution_count: null,
            metadata: {},
            outputs: [],
            source: [
              "import json\n",
              "rows = json.loads(" + JSON.stringify(JSON.stringify(r)) + ")\n",
              'cells = {(r["Subject"],r["Question"]) for r in rows}\n',
              'recorded = {(r["Subject"],r["Question"]) for r in rows if r["Source"]}\n',
              'print(len(recorded), "recorded of", len(cells), "cells")',
            ],
          },
        ],
      }),
      "ipynb",
    );
}
function poster(r, title) {
  const w = 1080,
    ctx = document.createElement("canvas").getContext("2d");
  let y = 48,
    body = "";
  function para(t, size, color = "#172f32") {
    if (!t) return;
    ctx.font = size + "px Arial";
    let line = "";
    const put = () => {
      body +=
        '<text x="48" y="' +
        y +
        '" font-size="' +
        size +
        '" fill="' +
        color +
        '">' +
        E(line) +
        "</text>";
      y += size * 1.38;
      line = "";
    };
    for (let word of t.split(/\s+/)) {
      if (ctx.measureText(line + " " + word).width > w - 96 && line) put();
      for (let c of word) {
        if (ctx.measureText(line + c).width > w - 96) put();
        line += c;
      }
      line += " ";
    }
    if (line) put();
  }
  para(title, 30);
  para(
    "27 Dec 2026 · AI agents · No human review · Original text CC BY-SA 4.0 · Source rights retained",
    16,
  );
  for (let x of r) {
    y += 32;
    body += '<path d="M48 ' + (y - 23) + 'H1032" stroke="#b9c7bf"/>';
    para(x.Subject + "   /   " + x.Question, 22, "#00685f");
    para(x.Answer, 21);
    para(x.Comparison, 17);
    para(x.Source + " · " + x.Locator, 15);
    para(x.URL, 14, "#445953");
  }
  return {
    w,
    h: Math.ceil(y + 20),
    svg:
      '<svg xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif" width="1080" height="' +
      Math.ceil(y + 20) +
      '"><rect width="100%" height="100%" fill="#f9f8f2"/>' +
      body +
      "</svg>",
  };
}
async function pictures(r, title, scale) {
  const x = poster(r, title);
  if (!scale) return download(x.svg, "svg", "image/svg+xml");
  const max = Math.floor(11500 / scale);
  if (x.h > max && r.length > 1) {
    if (!window.JSZip) await library("pptxgen.bundle.js");
    let zip = new JSZip();
    for (let i = 0; i < r.length; i++)
      zip.file(
        "answer-" + String(i + 1).padStart(3, "0") + ".png",
        await png(poster([r[i]], title), scale),
      );
    return download(
      await zip.generateAsync({ type: "blob" }),
      "zip",
      "application/zip",
    );
  }
  download(await png(x, scale), "png", "image/png");
}
async function png(x, k) {
  const img = new Image(),
    canvas = document.createElement("canvas");
  img.src = URL.createObjectURL(new Blob([x.svg], { type: "image/svg+xml" }));
  await img.decode();
  canvas.width = x.w * k;
  canvas.height = x.h * k;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(img.src);
  return new Promise((ok) => canvas.toBlob(ok));
}
