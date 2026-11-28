// Draws the last year of contributions as a court calendar on a VHS screen:
// one cell per day, brighter on busier days, the busiest day in yellow.
//
//   GITHUB_TOKEN=... node scripts/vhs-court-calendar.mjs <user> <out.svg>
//   node scripts/vhs-court-calendar.mjs --data days.json <out.svg>
//
// days.json: { "total": 123, "days": [{ "date": "2026-01-01", "count": 3, "level": 2 }, ...] }

import { writeFileSync, readFileSync } from "node:fs";
import { graphql } from "./lib.mjs";
import { VHS, screen } from "./vhs-lib.mjs";

const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function fetchCalendar(user) {
  const data = await graphql(
    `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
      totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } } }`,
    { login: user },
  );
  const cal = data.user.contributionsCollection.contributionCalendar;
  return {
    total: cal.totalContributions,
    days: cal.weeks.flatMap((w) => w.contributionDays).map((d) => ({
      date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0,
    })),
  };
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const FILL = ["#ffffff", "#7f8cff", "#a9b2ff", "#d4d9ff", "#ffffff"];
const OPAC = [0.07, 0.55, 0.75, 0.9, 1];

function longestStreak(days) {
  let best = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

function render({ total, days }) {
  const W = 800, H = 228;
  const cell = 13.6, size = 10.6, gx = 40, gy = 74;
  const offset = new Date(days[0].date + "T00:00:00Z").getUTCDay();
  const busiest = days.reduce((a, b) => (b.count > a.count ? b : a), days[0]);
  const active = days.filter((d) => d.count > 0).length;

  const cells = [], months = [];
  let lastMonth = -1, lastCol = -9;
  days.forEach((d, i) => {
    const idx = i + offset;
    const col = Math.floor(idx / 7), row = idx % 7;
    const x = gx + col * cell, y = gy + row * cell;
    const m = new Date(d.date + "T00:00:00Z").getUTCMonth();
    if (m !== lastMonth && row === 0 && col < 51 && col - lastCol >= 3) {
      months.push(`<text x="${x}" y="${gy - 8}" class="mono" font-size="10" fill="${VHS.dim}">${MONTHS[m]}</text>`);
      lastMonth = m; lastCol = col;
    }
    const top = d.date === busiest.date && d.count > 0;
    cells.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="1.5" fill="${top ? VHS.yellow : FILL[d.level]}" opacity="${top ? 1 : OPAC[d.level]}"${top ? ' class="blink"' : ""}><title>${d.date}: ${d.count}</title></rect>`);
  });

  const statsX = gx;
  const statsY = gy + 7 * cell + 26;
  const body = `
    <text x="40" y="44" class="head" font-size="30" fill="${VHS.ink}">THE COURT RECORD</text>
    <text x="${W - 40}" y="44" class="mono" font-size="14" fill="${VHS.dim}" text-anchor="end">DAYS IN SESSION · LAST 12 MONTHS</text>
    ${months.join("")}
    ${cells.join("")}
    <text x="${statsX}" y="${statsY}" class="mono" font-size="13" fill="${VHS.ink}"><tspan fill="${VHS.yellow}">${total}</tspan> CONTRIBUTIONS · <tspan fill="${VHS.yellow}">${active}</tspan> DAYS IN COURT · LONGEST TRIAL <tspan fill="${VHS.yellow}">${longestStreak(days)}</tspan> DAYS · BIGGEST HEARING <tspan fill="${VHS.yellow}">${busiest.count}</tspan></text>`;

  return screen(W, H, `Contribution calendar: ${total} contributions in the last year`, body);
}

const args = process.argv.slice(2);
let data, out;
if (args[0] === "--data") {
  data = JSON.parse(readFileSync(args[1], "utf8"));
  out = args[2];
} else {
  data = await fetchCalendar(args[0]);
  out = args[1];
}
writeFileSync(out, render(data));
console.log(`wrote ${out}: ${data.total} contributions over ${data.days.length} days`);
