const palettes = [
  { background: "#172d3a", accent: "#d9b66f", light: "#f4e9cf", dark: "#10212b" },
  { background: "#422a35", accent: "#dfbb78", light: "#f5e8d1", dark: "#30202a" },
  { background: "#25423d", accent: "#dfbd74", light: "#f2e9d2", dark: "#1a332f" },
  { background: "#343452", accent: "#e0bd7a", light: "#f3ead4", dark: "#272740" },
  { background: "#704134", accent: "#e5c27c", light: "#f7e9d0", dark: "#563128" },
];

function hashString(value) {
  let hash = 0;
  for (const character of value) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapTitle(title, limit = 19) {
  const lines = [];
  let line = "";

  for (const word of String(title ?? "Untitled").trim().split(/\s+/)) {
    if (line && `${line} ${word}`.length > limit) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) {
    lines.push(line);
  }

  if (lines.length > 4) {
    return [...lines.slice(0, 3), `${lines.slice(3).join(" ").slice(0, limit - 1)}…`];
  }
  return lines;
}

export function createBookCoverSvg(book) {
  const identity = `${book.id ?? ""}:${book.title ?? ""}:${book.genre ?? ""}`;
  const palette = palettes[hashString(identity) % palettes.length];
  const titleLines = wrapTitle(book.title);
  const titleSize = titleLines.length > 3 ? 26 : titleLines.length > 2 ? 30 : 35;
  const titleStart = 365 - ((titleLines.length - 1) * 38) / 2;
  const title = titleLines
    .map(
      (line, index) =>
        `<tspan x="200" y="${titleStart + index * 38}">${escapeXml(line.toUpperCase())}</tspan>`,
    )
    .join("");
  const rays = Array.from({ length: 24 }, (_, index) => {
    const angle = (index * Math.PI) / 12;
    const innerRadius = index % 2 ? 87 : 61;
    const startX = 200 + Math.cos(angle) * innerRadius;
    const startY = 205 + Math.sin(angle) * innerRadius;
    const endX = 200 + Math.cos(angle) * 119;
    const endY = 205 + Math.sin(angle) * 119;
    return `<path d="M${startX.toFixed(1)} ${startY.toFixed(1)}L${endX.toFixed(1)} ${endY.toFixed(1)}"/>`;
  }).join("");
  const author = escapeXml(book.author || "Anonymous");
  const genre = escapeXml(book.genre || "Classics").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="580" viewBox="0 0 400 580">
<rect width="400" height="580" fill="${palette.background}"/>
<path d="M18 18H382V562H18zM29 29H371V551H29z" fill="none" stroke="${palette.accent}" stroke-width="2"/>
<path d="M38 43h324M38 537h324" fill="none" stroke="${palette.accent}" stroke-width="1"/>
<path d="M45 51l9 9-9 9-9-9zM355 51l9 9-9 9-9-9zM45 511l9 9-9 9-9-9zM355 511l9 9-9 9-9-9z" fill="${palette.accent}"/>
<text x="200" y="91" fill="${palette.light}" font-family="Georgia,serif" font-size="16" letter-spacing="5" text-anchor="middle">AYUBOOKS</text>
<path d="M92 113h216M115 121h170" fill="none" stroke="${palette.accent}" stroke-width="1"/>
<path d="M200 135l10 34 31-18-18 31 34 10-34 10 18 31-31-18-10 34-10-34-31 18 18-31-34-10 34-10-18-31 31 18z" fill="none" stroke="${palette.accent}" stroke-width="2"/>
<circle cx="200" cy="205" r="119" fill="${palette.dark}" stroke="${palette.accent}" stroke-width="2"/>
<circle cx="200" cy="205" r="88" fill="${palette.background}" stroke="${palette.accent}" stroke-width="1"/>
<g fill="none" stroke="${palette.accent}" stroke-width="1.5">${rays}</g>
<circle cx="200" cy="205" r="48" fill="${palette.dark}" stroke="${palette.accent}" stroke-width="2"/>
<path d="M200 169l9 25 25 11-25 9-9 25-9-25-25-9 25-11z" fill="${palette.accent}"/>
<circle cx="200" cy="205" r="8" fill="${palette.light}"/>
<path d="M112 300h176M132 307h136" fill="none" stroke="${palette.accent}" stroke-width="1"/>
<text fill="${palette.light}" font-family="Georgia,'Times New Roman',serif" font-size="${titleSize}" font-weight="bold" letter-spacing="1.5" text-anchor="middle">${title}</text>
<path d="M95 455h210" fill="none" stroke="${palette.accent}" stroke-width="1"/>
<text x="200" y="483" fill="${palette.accent}" font-family="Georgia,serif" font-size="13" letter-spacing="2.5" text-anchor="middle">${author}</text>
<text x="200" y="520" fill="${palette.light}" font-family="Georgia,serif" font-size="10" letter-spacing="3" text-anchor="middle">${genre}</text>
</svg>`;

  return svg;
}

export function createBookCoverDataUrl(book) {
  return `data:image/svg+xml,${encodeURIComponent(createBookCoverSvg(book))}`;
}
