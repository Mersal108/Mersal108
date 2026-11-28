// Shared look for the "Better Call Mersal" VHS pictures: colours, fonts and
// the blue CRT screen (scanlines, REC dot, rolling tracking band).

export const VHS = {
  blue: "#0b159a",
  deep: "#050a52",
  ink: "#e9ecff",
  dim: "#9aa3f5",
  yellow: "#ffd23f",
  red: "#ff3b30",
};

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function screen(W, H, label, body, extraCss = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
  <defs>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity="0.18"/></pattern>
    <radialGradient id="glow" cx="50%" cy="45%" r="75%">
      <stop offset="0%" stop-color="#1a28c9"/><stop offset="60%" stop-color="${VHS.blue}"/><stop offset="100%" stop-color="${VHS.deep}"/>
    </radialGradient>
    <linearGradient id="track" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="50%" stop-color="#fff" stop-opacity="0.16"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="tv"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <style>
      .mono{font-family:'Courier New',Courier,monospace;font-weight:700}
      .head{font-family:Impact,'Arial Narrow Bold','Arial Black',sans-serif;letter-spacing:2px}
      .blink{animation:blink 1.1s steps(1) infinite}
      @keyframes blink{50%{opacity:0}}
      .roll{animation:roll 6s linear infinite}
      @keyframes roll{0%{transform:translateY(-60px)}100%{transform:translateY(${H + 60}px)}}${extraCss}
      @media (prefers-reduced-motion:reduce){*{animation:none!important}}
    </style>
  </defs>
  <g clip-path="url(#tv)">
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <circle cx="${W - 28}" cy="20" r="5" fill="${VHS.red}" class="blink"/>
    ${body}
    <rect class="roll" width="${W}" height="44" fill="url(#track)"/>
    <rect width="${W}" height="${H}" fill="url(#scan)"/>
  </g>
</svg>
`;
}
