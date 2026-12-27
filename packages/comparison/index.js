(function (root) {
  function select(rows, { topic, q, s, filter }) {
    return rows
      .map((a, i) => ({ ...a, i }))
      .filter(
        (a) =>
          (!a.section || s.every(n => a.answers[n])) &&
          (q < 0 || q === a.i) &&
          (topic === "All topics" || topic === a.topic || topic === a.section) &&
          (!filter ||
            (filter === 1
              ? s.every((n) => a.answers[n])
              : s.some((n) => !a.answers[n]))),
      );
  }
  function combine(a, b, op) {
    if (op === "union") return [...new Set([...a, ...b])];
    if (op === "intersection") return a.filter((n) => b.includes(n));
    if (op === "difference") return a.filter((n) => !b.includes(n));
    throw Error("Unsupported set operation");
  }
  const api = { select, combine };
  if (typeof module !== "undefined") module.exports = api;
  else root.comparison = api;
})(globalThis);
