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
module.exports=wheel
