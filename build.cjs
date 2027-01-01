const fs = require("fs");
global.window = global;
for (const n of ["faith", "museum", "faith-depth", "readings"]) require("./" + n + ".js");
const countryDepth = [...require("./harvest/countries/heritage.json"), ...require("./harvest/countries/indicators.json")];
fs.writeFileSync("country-depth.js", "window.countryDepth="+JSON.stringify(countryDepth)+";\n");
const studies=Object.fromEntries(["faiths","countries"].map(group=>[group,
 fs.readFileSync("harvest/studies/"+group+".jsonl","utf8").trim().split("\n").map(line=>JSON.parse(line))]));
// Share repeated text across subjects in the browser while retaining full API records.
const dictionary=[], refs=new Map();
const compact=JSON.stringify(studies,(_,v)=>{
 if(typeof v!=="string" || v.length<12) return v;
 if(!refs.has(v)){refs.set(v,dictionary.length); dictionary.push(v)}
 return {ref:refs.get(v)};
});
fs.writeFileSync("study-data.js","window.studies=(()=>{const words="+JSON.stringify(dictionary)+";return JSON.parse("+JSON.stringify(compact)+",(_,v)=>v?.ref===undefined?v:words[v.ref])})();\n");
const data = { faiths: [...faith, ...collections, ...faithDepth,...studies.faiths], countries: [...country,...countryDepth,...studies.countries] },
  groups = {
    faiths: ["Buddhism", "Christianity", "Hinduism", "Islam", "Judaism"],
    countries:
      "Algeria Egypt Indonesia Iraq Morocco Pakistan Sudan Syria Turkey Yemen".split(
        " ",
      ),
  },
  shell = fs.readFileSync("shell.html", "utf8"),
  pins = require("./compare.json");
const E = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (h, t) => '<a href="' + E(h) + '">' + E(t) + "</a>",
  list = (a) => "<ul>" + a.map((t) => "<li>" + t + "</li>").join("") + "</ul>";
function write(path, t) {
  fs.mkdirSync(path || ".", { recursive: true });
  fs.writeFileSync((path ? path + "/" : "") + "index.html", t);
}
function doc(title, text) {
  return (
    '<div class="doc"><span class="eyebrow">Compare · islam.museum</span><h1>' +
    E(title) +
    "</h1>" +
    text +
    "</div>"
  );
}
function page(path, title, text, active = false) {
  let t = shell
    .replace("<title>Compare", "<title>" + E(title) + " · Compare")
    .replace(
      "<header></header>",
      '<header><div class="wrap"><a class="brand" href="/">Compare <small>islam.museum</small></a><div class="flex"><a href="/faiths/">Faiths</a><a href="/countries/">Countries</a><a href="/what-if/">What if?</a><a href="/comparisons/">Comparisons</a><a href="/coverage/">Coverage</a><a href="/api/">API</a></div></div></header>',
    )
    .replace("<main></main>", '<main id="grid">' + doc(title, text) + "</main>")
    .replace(
      "<footer></footer>",
      '<footer><a href="/">Workspace</a><a href="/questions/">Questions</a><a href="/coverage/">Coverage</a><a href="/engineering/">Engineering</a><a href="/about/">About</a></footer>',
    );
  if (!active)
    t = t
      .replace(/<script.*?<\/script>/g, "")
      .replace('<main id="grid">', '<main id="grid">');
  else t = t.replace('<main id="grid">', "<main>");
  write(path, t);
}
function recipe(g, s, q = -1, view = 0, topic = "All topics", filter = 0) {
  return (
    "/#" +
    encodeURIComponent(
      JSON.stringify({ v: 1, g, s, topic, filter, view, pivot: false, q }),
    )
  );
}
function detail(a, s) {
  return (
    "<article><h3>" +
    E(a.question) +
    "</h3>" + (a.study?.startsWith("reading-") ? "<p>Close reading · Each passage is a prompt for interpretation. The highlighted English term can have different meanings across translations. These examples do not define a whole faith.</p>" : "") +
    s
      .map((n) => {
        let r = a.answers[n];
        return (
          "<p><b>" +
          n +
          "</b> · " +
          (r
            ? [r, ...(r.more || [])]
                .map(
                  (z) =>
                    (z.focus ? E(z.text).replace(E(z.focus),"<mark>"+E(z.focus)+"</mark>") : E(z.text)) + " " + link(z.url, z.source + " · " + z.loc),
                )
                .join("<br>")
            : "Not recorded yet") +
          "</p>"
        );
      })
      .join("") +
    "</article>"
  );
}
let questions = [],
  api = {};
for (let [g, ns] of Object.entries(groups)) {
  let start =
    g === "faiths"
      ? ["Christianity", "Islam", "Judaism"]
      : ["Egypt", "Iraq", "Yemen"];
  function table(s) {
    return (
      "<p>Examples from selected sources. Gaps describe this collection. AI agents prepared these examples without human review.</p>" +
      data[g].filter(a => !a.study && (!a.section || s.every(n => a.answers[n]))).map((a) => detail(a, s)).join("")
    );
  }
  for (let [i, n] of ns.entries())
    for (let m of ns.slice(i + 1))
      page(
        g + "/" + n.toLowerCase() + "/" + m.toLowerCase(),
        n + " and " + m,
        table([n, m]),
        true,
      );
  page(g, "Compare " + g, table(start), true);
  if (g==="countries") page("countries/all", "Compare all ten countries", table(ns), true);
  if (g==="faiths") page("faiths/all", "Compare all five faiths", table(ns), true);
  if (g === "faiths")
    for (let path of ["", "bench"])
      page(path, "Compare faiths", table(start), true);
  questions.push("<h2>" + g[0].toUpperCase() + g.slice(1) + "</h2>");
  data[g].forEach((a, i) => {
    let slug =
      g +
      "-" +
      a.question
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, "");
    questions.push(
      "<p>" + link("/questions/" + slug + "/", a.question) + "</p>",
    );
    page(
      "questions/" + slug,
      a.topic,
      link(recipe(g, a.section ? Object.keys(a.answers) : ns, i), "Open in workspace") + detail(a, a.section ? Object.keys(a.answers) : ns),
    );
  });
  api[g] = data[g];
}
page("questions", "Questions", questions.join(""));
let tours = [
  [
    "When is a fast observed?",
    recipe("faiths", groups.faiths, 0, 2),
    "Open two examples and compare how their sources describe timing.",
  ],
  [
    "A journey in five traditions",
    recipe("faiths", groups.faiths, 1),
    "Select a destination. Open its source and look for who is expected to travel.",
  ],
  [
    "Giving and receiving",
    recipe("faiths", groups.faiths, 2, 2),
    "Which accounts describe different gifts to similar recipients?",
  ],
  [
    "Voices in worship",
    recipe("faiths", groups.faiths, 5),
    "Pivot the table to read down one question.",
  ],
  [
    "Objects in three museums",
    recipe("countries", ["Algeria", "Iraq", "Yemen"], -1, 0, "Objects"),
    "Open the examples and follow one object to its catalogue.",
  ],
  [
    "The reach of a collection",
    recipe("countries", ["Egypt", "Morocco", "Sudan"], -1, 0, "Faith & place"),
    "Check where a building stands before drawing conclusions about a country.",
  ],
  [
    "Where are the gaps?",
    recipe("countries", groups.countries, -1, 1, "Writing", 2),
    "Read the matrix. Which questions need more documentation?",
  ],
  [
    "Manuscripts and memory",
    recipe("faiths", ["Buddhism", "Hinduism", "Judaism"], -1, 0, "Collections"),
    "Inspect the object descriptions, then compare the manuscript row.",
  ],
  [
    "An imagined delay",
    "/what-if/journey/",
    "Move a departure and check which dates still fit the route.",
  ],
];
page(
  "tours",
  "Guided comparisons",
  tours
    .map(
      ([t, u, p], i) =>
        "<article><h2>" +
        link(u, i + 1 + ". " + t) +
        "</h2><p>" +
        p +
        "</p></article>",
    )
    .join(""),
);
page(
  "about",
  "About Compare",
  `<p>Compare brings faith traditions and country collections into one table. Start with ${link("/tours/", "a guided comparison")} or choose ${link("/questions/", "a question")}. Select any answer to see its source and locator.</p>
<h2>How to read the table</h2><p>Each answer gives an example. A Catholic fast does not describe every Christian fast. A museum may document a place beyond the country in its name. Similar practices do not establish a common origin. “Not recorded yet” describes a gap in this selection.</p>
<p>Readings group selected examples by a named feature. These editorial comparisons await independent review. The ${link("/coverage/", "coverage audit")} measures the underlying collections, which are larger than this curated table.</p>
<h2>Reading across traditions</h2><p>The <a href="/faiths/all/">five-faith table</a> pairs 100 shared subject questions, 25 comparisons of festivals and places, and 900 close-reading prompts. The latter show excerpts selected by matching English terms and inflections, then ranking for context and variety. A selected passage may invite a different interpretation of the term or leave the question open. Shared vocabulary cannot establish shared doctrine. Read the surrounding passages before drawing conclusions.</p>
<p>The selections draw on the 1917 Jewish Publication Society Tanakh, the World English Bible New Testament, Pickthall’s Quran, Ganguli’s Mahabharata and Bhikkhu Sujato’s translations on SuttaCentral. These are limited selections from English editions. The Hebrew Bible also forms part of Christian scripture. Names, punctuation and archaic expressions reflect the editions. Ellipses indicate excerpts. Select a cell for the locator and source.</p>
<h2>Comparing countries</h2><p>The expanded questions include the <a href="https://www.fao.org/faostat/en/">FAOSTAT</a> food balances, agriculture and land series, <a href="https://doi.org/10.23696/vdemds26">V-Dem v16</a> model estimates and <a href="https://doi.org/10.7910/DVN/LEJUQZ">UN General Assembly roll calls</a> compiled in <a href="https://cran.r-project.org/package=unvotes">unvotes</a>. For each motion we show recorded votes on the same date, including abstentions. A vote cannot summarise a country’s position over time. Food supply describes availability. Actual consumption may differ. V-Dem scores are uncertain estimates, with response anchors and intervals in the source panel where available.</p><p>The <a href="/countries/all/">ten-country table</a> includes museum records, UNESCO World Heritage sites, historical profiles from the <a href="https://github.com/factbook/factbook.json/tree/144d6977b2b01ac1cbd220de754c0a005616760b">World Factbook archive</a> and <a href="https://datatopics.worldbank.org/world-development-indicators/">World Development Indicators</a>. Archived names, territorial descriptions and observances reflect the cited profile. Historical examples refer to places within present-day countries.</p><p>For each indicator we choose the latest year in the snapshot with a value for all ten countries. Years differ across indicators. Estimates, reporting methods and geographic definitions can vary. Select a cell for its series code and source. Bars start at zero and scale to the largest visible value in that row. We omit bars for rows with negative values. Missing records are left blank in the source data.</p><h2>What-if scenarios</h2><p>Recorded places include attributed <a href="https://pleiades.stoa.org/downloads">Pleiades data</a> under <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. The Met Open Access supplies object metadata. Tags and imagined branches are editorial additions. The model uses fixed choices and illustrative arithmetic. It cannot establish an alternative history.</p><p>Explore ${link("/scenarios/","10,000 historical questions")} based on distinct records from museum collections and UNESCO. The opening examples were written individually. Most other prompts use recurring patterns based on roles, relationships, activities or materials. A date tag describes the broad period of the evidence. A place or faith tag can reflect context. Every imagined outcome is a possibility to question. Each file includes the original source, and visitors can add their own ideas to a Markdown copy.</p><p>The ${link("/what-if/journey/", "itinerary study")} checks whether dates and routes still fit after a change. An inconsistency cannot tell us which alternative history might have followed. The 2,000 archived journey variations remain accessible by link outside the active scenario catalogue.</p>
<h2 id="settlements">Settlements and distances</h2><p>Our <a href="https://download.geonames.org/export/dump/cities1000.zip">GeoNames cities1000</a> snapshot is dated 1 January 2027. We include populated places and administrative seats (PPL, PPLA through PPLA4 and PPLC) with at least 1,000 listed inhabitants. We exclude neighbourhoods and historical settlements. Counts depend on how the gazetteer represents each country. Population dates vary and totals cover the selected records. Administrative codes and country assignments follow GeoNames, including in disputed areas. Straight-line distances use a spherical Earth with a radius of 6,371 km. <a href="https://download.geonames.org/export/dump/readme.txt">GeoNames data definitions</a> · CC BY 4.0.</p>
<h2>Festivals and places</h2><p>These comparisons use examples from museum catalogues and editorial summaries. Regional practices vary. A place can have several religious histories. Follow each record to its original sources for the local context.</p>
<h2>People and privacy</h2><p>AI agents built this edition. No human reviewer has approved the comparisons. There is no tracking or sign-in. Saved notes stay in this browser. Links contain the selection. Anyone with a link can read that selection on this website. Following an external citation opens its publisher’s site.</p><p>For corrections, give the collection editor the question, subject and source locator. For citation, include Compare, the question and subject, the snapshot date of 27 December 2026 and the linked source. Original editorial text is CC BY-SA 4.0. Individual sources retain their terms.</p>`,
);
page(
  "engineering",
  "From a record to an answer",
  `<p>Open ${link(recipe("countries", ["Yemen", "Iraq"], 10), "the objects comparison")}. The Yemen column starts with an astrolabe. Its source opens a specific row of a specific revision. The identifier stays attached when the table is pivoted.</p>
<h2>Collection → question → cell</h2><p>The ${link("https://github.com/amado2k5/compare-museums/blob/main/harvest/select.py", "selector")} filters catalogue records by type, retaining up to four sourced examples per cell in file order. The Islam adapter uses four manually checked YAML records. Other faith answers are editorial summaries with locators. The ${link("/coverage/", "audit")} counts records separately.</p><p>The browser reads a versioned selection from the URL fragment. It validates subjects, filters, row numbers and views against the local dataset. The table and evidence matrix use the same selected rows. Readings cover twelve questions with manually assigned features. The ${link("/what-if/14-what-if.md", "journey study")} uses a separate dataset.</p>
<h2>Local build</h2><p>Run <code>node build.cjs</code>, then <code>python3 serve.py</code>. The generated pages include all 55 pairs. HTML provides a readable fallback. Browser scripts add interactive controls. The XLSX writer loads only when requested. Fonts, icons and scripts are local.</p><p>${link("https://github.com/amado2k5/compare-museums/blob/main/README.md", "Work remaining")} · ${link("/data/", "Data and revisions")} · ${link("https://github.com/amado2k5/compare-museums/blob/main/tests/browser.cjs", "Browser checks")}</p>`,
);
fs.mkdirSync("api", { recursive: true });
fs.writeFileSync("api/questions.json", JSON.stringify(api, null, 2));
fs.writeFileSync("api/readings.json", JSON.stringify(readings, null, 2));
for (let path of ["api", "data"])
  page(
    path,
    "Data and revisions",
    "<p>Snapshot of 27 December 2026. The 2,000 legacy journey trials are archived outside the catalogue. Original entries link to their sources. See the source terms before reusing material.</p>" +
      list([
        link("/api/questions.json", "Questions, examples and sources · JSON"),
        link("/api/readings.json", "Editorial features · JSON"),
        link("/coverage/audit.json", "Coverage audit · JSON"),
        link("/compare.json", "Museum revisions · JSON"),
      ]) +
      "<h2>Source repositories</h2>" +
      list(
        Object.keys(pins)
          .sort()
          .map((n) =>
            link(
              "https://github.com/amado2k5/" + n + "-museum/tree/" + pins[n],
              n + " · " + pins[n].slice(0, 12),
            ),
          ),
      ),
  );
page(
  "shared",
  "Shared practices",
  "<p>Each page compares five examples on one feature. Similarity does not establish a shared origin. These groupings still need independent review.</p>" +
    list(
      Object.entries(readings).map(([k, [common, feature, values]]) => {
        const i = faith.findIndex((q) => q.topic === k),
          slug = "shared/" + k.toLowerCase().replaceAll(" ", "-");
        page(
          slug,
          k,
          "<p>" +
            E(common) +
            "</p><h2>" +
            E(feature) +
            "</h2>" +
            list(groups.faiths.map((n, j) => n + " · " + E(values[j]))) +
            link(
              recipe("faiths", groups.faiths, i, 2),
              "Edit this comparison",
            ) +
            detail(faith[i], groups.faiths),
        );
        return link("/" + slug + "/", k + " · " + common);
      }),
    ),
);
page('api','API and MCP',`<p>Read sourced comparisons without an account. Preserve the source URL, locator, credit and terms for each example. A gap means the collection has no answer yet.</p>
<p>Static files are cached for 120 seconds. Compare sets no application quota. Cache catalogue responses and use individual case URLs for details. Infrastructure limits can apply.</p><h2>Case libraries</h2><p><a href="/api/v1/comparison/index.json">15,248 pairwise comparisons</a> · <a href="/api/v1/scenario/index.json">10,000 imagined historical scenarios</a>. Each entry has its own JSON and HTML address. MCP clients can use search_cases and get_case with kind comparison or scenario.</p><h2>HTTP API</h2><p>Start with <a href="/api/v1/index.json">the question catalogue</a> or the <a href="/openapi/v1.json">OpenAPI description</a>. Use the identifier and subject names exactly as listed.</p>
<p><a href="/api/v1/search?q=fasting">Search for fasting</a> · <a href="/api/v1/compare?id=faiths-when-do-people-fast&amp;left=Islam&amp;right=Judaism">Compare two examples</a> · <a href="/data/">Download data</a></p>
<h2>Read-only MCP</h2><p>Use Streamable HTTP with <code>https://compare.islam.museum/v1/graph/mcp</code>. The stateless endpoint supports initialize, tools/list and tools/call. Send JSON-RPC via POST. No account is required.</p>
<p>Use <code>search_questions</code> to find an identifier, <code>get_question</code> to open it and <code>compare_subjects</code> for a pair. Each answer links to evidence. No tool can change a record.</p>
<h2>Crawler discovery</h2><p><a href="/.well-known/api-catalog">API catalogue</a> · <a href="/llms.txt">AI reader guide</a> · <a href="/robots.txt">Crawler rules</a> · <a href="/sitemap.xml">Sitemap</a></p>`)
