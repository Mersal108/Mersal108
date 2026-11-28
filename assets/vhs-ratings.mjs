// Draws the top languages of your public repos as a late-night TV ratings
// board: one bar per language, sized by its share of your code.
//
//   GITHUB_TOKEN=... node scripts/vhs-ratings.mjs <user> <out.svg>
//   node scripts/vhs-ratings.mjs --data languages.json <out.svg>
//
// languages.json: [{ "name": "TypeScript", "color": "#3178c6", "size": 12345 }, ...]

import { writeFileSync, readFileSync } from "node:fs";
import { graphql } from "./lib.mjs";
import { VHS, screen, esc } from "./vhs-lib.mjs";

async function fetchLanguages(user) {
  const data = await graphql(
    `query($login: String!) { user(login: $login) {
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
        nodes { languages(first: 20, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } } } } } }`,
    { login: user },
  );
  const totals = new Map();
  for (const repo of data.user.repositories.nodes) {
    for (const { size, node } of repo.languages.edges) {
      const t = totals.get(node.name) ?? { name: node.name, color: node.color ?? "#94a3b8", size: 0 };
      t.size += size;
      totals.set(node.name, t);
    }
  }
  return [...totals.values()];
}

function render(langs) {
  const W = 800, H = 266;
  const total = langs.reduce((s, l) => s + l.size, 0) || 1;
  const top = [...langs].sort((a, b) => b.size - a.size).slice(0, 6);
  const max = top[0]?.size ?? 1;
  const x0 = 210, barMax = 470, y0 = 74, row = 26;

  const rows = top.map((l, i) => {
    const y = y0 + i * row;
    const w = Math.max(6, Math.round((l.size / max) * barMax));
    const pct = ((l.size / total) * 100).toFixed(1);
    const delay = (i * 0.15).toFixed(2);
    return `
    <g>
      <text x="40" y="${y + 14}" class="mono" font-size="14" fill="${VHS.dim}">CH ${String(i + 1).padStart(2, "0")}</text>
      <rect x="92" y="${y + 3}" width="12" height="12" fill="${l.color}" stroke="${VHS.ink}" stroke-width="1"/>
      <text x="114" y="${y + 14}" class="mono" font-size="15" fill="${VHS.ink}">${esc(l.name.toUpperCase())}</text>
      <rect x="${x0}" y="${y + 2}" width="${barMax}" height="14" fill="${VHS.ink}" opacity="0.08"/>
      <rect x="${x0}" y="${y + 2}" width="${w}" height="14" fill="${i === 0 ? VHS.yellow : VHS.ink}" class="grow" style="animation-delay:${delay}s"/>
      <text x="${W - 40}" y="${y + 14}" class="mono" font-size="15" fill="${i === 0 ? VHS.yellow : VHS.ink}" text-anchor="end">${pct}%</text>
    </g>`;
  }).join("");

  const body = `
    <text x="40" y="44" class="head" font-size="30" fill="${VHS.ink}">TONIGHT'S RATINGS</text>
    <text x="${W - 40}" y="44" class="mono" font-size="14" fill="${VHS.dim}" text-anchor="end">SHARE OF CODE · PUBLIC REPOS</text>
    ${rows}
    <text x="40" y="${H - 18}" class="mono" font-size="12" fill="${VHS.dim}">#1 IN ITS TIME SLOT. RATINGS UPDATE HOURLY. VOID WHERE PROHIBITED BY SCOPE CREEP.</text>`;

  return screen(W, H, "Top languages as a TV ratings board", body, `
      .grow{transform-box:fill-box;transform-origin:left;animation:grow 1.2s ease-out both}
      @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}`);
}

const args = process.argv.slice(2);
let data, out;
if (args[0] === "--data") {
  data = JSON.parse(readFileSync(args[1], "utf8"));
  out = args[2];
} else {
  data = await fetchLanguages(args[0]);
  out = args[1];
}
writeFileSync(out, render(data));
console.log(`wrote ${out}: ${data.length} languages`);
