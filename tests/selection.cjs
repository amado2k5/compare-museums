const { select, combine } = require("../packages/comparison"),
  data = require("../api/questions.json"),
  assert = require("node:assert/strict");
let seed = 752;
function next(n) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * n);
}
for (let i = 0; i < 1000; i++) {
  const rows = next(2) ? data.faiths : data.countries,
    all = [...new Set(rows.flatMap((a) => Object.keys(a.answers)))],
    s = all.filter(() => next(2));
  if (!s.length) s.push(all[0]);
  let state = {
    s,
    filter: next(4),
    q: next(5) ? -1 : next(rows.length),
    topic: next(2) ? "All topics" : rows[next(rows.length)].topic,
  };
  let oracle = [];
  for (let j = 0; j < rows.length; j++) {
    let a = rows[j],
      count = Object.keys(a.answers).filter((n) => s.includes(n)).length;
    if (a.section && count !== s.length) continue;
    if (state.q !== -1 && j !== state.q) continue;
    if (state.topic !== "All topics" && state.topic !== a.topic) continue;
    if (
      (state.filter === 1 && count < s.length) ||
      (state.filter >= 2 && count === s.length)
    )
      continue;
    oracle.push(j);
  }
  for (let subjects of [s, s.slice().reverse()])
    assert.deepEqual(
      select(rows, { ...state, s: subjects }).map((x) => x.i),
      oracle,
    );
  assert.deepEqual(combine(s, s, "union"), s);
  assert.deepEqual(combine(s, all, "intersection"), s);
  assert.deepEqual(combine(s, s, "difference"), []);
}
console.log(
  "1000 repeatable selections and reversed orders matched the reference loop",
);
