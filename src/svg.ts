import { SPECIES, humanAge } from "./monsters.js";
import { spriteSvg } from "./sprites.js";
import type { Dungeon, Tag } from "./types.js";

const C = {
  bg: "#1d1d2c", panel: "#26263a", line: "#3a3a55", text: "#f8f9fa", dim: "#a9b1d6",
  red: "#e63946", gold: "#f4b942", cyan: "#4cc9f0",
};
const TAG_COLOR: Record<Tag, string> = {
  TODO: "#5fbf4f", FIXME: "#8e7cc3", HACK: "#f4b942", XXX: "#c0caf5", BUG: "#e63946",
};
const FONT = `font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace"`;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function text(x: number, y: number, s: string, size: number, fill: string, extra = "") {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${FONT} ${extra}>${esc(s)}</text>`;
}

function bar(x: number, y: number, w: number, frac: number, fill: string, h = 8) {
  const fw = Math.max(2, Math.round(w * Math.min(1, frac)));
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${C.line}"/><rect x="${x}" y="${y}" width="${fw}" height="${h}" rx="2" fill="${fill}"/>`;
}

function torch(x: number, y: number) {
  return `<g><rect x="${x}" y="${y + 10}" width="6" height="16" fill="#6b4f2a"/><g class="flame"><rect x="${x - 2}" y="${y}" width="10" height="10" fill="${C.gold}"/><rect x="${x}" y="${y - 4}" width="6" height="6" fill="${C.red}"/></g></g>`;
}

export function renderSvg(d: Dungeon, opts: { top?: number } = {}): string {
  const W = 860;
  const top = d.monsters.slice(1, 1 + (opts.top ?? 5));
  const rowH = 44;
  const bodyH = Math.max(290, top.length * rowH + 40);
  const H = 92 + bodyH + 56;
  const p: string[] = [];

  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="TODO Dungeon: ${esc(d.name)}, ${d.totals.monsters} monsters">`);
  p.push(`<style>
    .bob{animation:bob 1.6s ease-in-out infinite}
    .flame{animation:flick .35s steps(2) infinite}
    .pulse{animation:pulse 2s ease-in-out infinite}
    @keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
    @keyframes flick{0%{opacity:1}100%{opacity:.6}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.55}}
  </style>`);
  p.push(`<rect width="${W}" height="${H}" rx="14" fill="${C.bg}"/>`);
  // brick pattern
  p.push(`<defs><pattern id="brick" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H40M0 10H40M20 0V10M0 10V20M40 10V20" stroke="${C.line}" stroke-width="1" opacity=".35"/></pattern></defs>`);
  p.push(`<rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="10" fill="url(#brick)"/>`);

  // header
  p.push(torch(30, 26), torch(W - 36, 26));
  p.push(text(60, 46, "⚔ TODO DUNGEON", 26, C.gold, 'font-weight="700"'));
  p.push(text(62, 70, cut(d.name, 40), 14, C.dim));
  const badge = `THREAT: ${d.threat.title.toUpperCase()}`;
  const bw = badge.length * 8.6 + 24;
  p.push(`<g class="pulse"><rect x="${W - 60 - bw}" y="28" width="${bw}" height="28" rx="6" fill="${C.red}"/></g>`);
  p.push(text(W - 60 - bw + 12, 47, badge, 14, C.text, 'font-weight="700"'));
  p.push(text(W - 60 - bw, 74, `${d.totals.monsters} monsters · ${d.totals.levels} total levels`, 12, C.dim));

  const y0 = 92;
  if (!d.boss) {
    p.push(`<rect x="24" y="${y0}" width="${W - 48}" height="${bodyH}" rx="10" fill="${C.panel}"/>`);
    p.push(text(W / 2, y0 + bodyH / 2, "🏆 The dungeon is empty. Legendary.", 22, C.gold, 'text-anchor="middle"'));
  } else {
    const b = d.boss;
    // boss panel
    p.push(`<rect x="24" y="${y0}" width="300" height="${bodyH}" rx="10" fill="${C.panel}" stroke="${C.gold}" stroke-width="2"/>`);
    p.push(text(40, y0 + 26, "👑 BOSS", 14, C.gold, 'font-weight="700"'));
    p.push(text(308, y0 + 26, `Lv.${b.level}`, 14, C.gold, 'text-anchor="end" font-weight="700"'));
    const scale = 9;
    p.push(`<g class="bob">${spriteSvg(b.species, 174 - 6 * scale, y0 + 40, scale)}</g>`);
    const by = y0 + 40 + 12 * scale + 22;
    p.push(text(174, by, cut(b.name, 26), 16, C.text, 'text-anchor="middle" font-weight="700"'));
    p.push(text(174, by + 18, `${b.tag} · ${humanAge(b.ageDays)} old · ${b.tier}`, 11, TAG_COLOR[b.tag], 'text-anchor="middle"'));
    p.push(bar(44, by + 28, 260, 1, C.red, 10));
    p.push(text(174, by + 52, `${b.hp} HP`, 11, C.dim, 'text-anchor="middle"'));
    p.push(text(174, by + 70, cut(`${b.file}:${b.line}`, 34), 11, C.cyan, 'text-anchor="middle"'));
    p.push(text(174, by + 86, cut(`"${b.text}"`, 36), 11, C.dim, 'text-anchor="middle" font-style="italic"'));

    // the horde
    const lx = 344;
    const lw = W - lx - 24;
    p.push(`<rect x="${lx}" y="${y0}" width="${lw}" height="${bodyH}" rx="10" fill="${C.panel}"/>`);
    p.push(text(lx + 16, y0 + 26, "THE HORDE", 14, C.text, 'font-weight="700"'));
    if (!top.length) p.push(text(lx + 16, y0 + 60, "The boss stands alone. Strike now.", 13, C.dim));
    top.forEach((m, i) => {
      const ry = y0 + 44 + i * rowH;
      p.push(spriteSvg(m.species, lx + 16, ry, 3));
      p.push(text(lx + 62, ry + 14, cut(m.name, 24), 13, C.text, 'font-weight="700"'));
      p.push(text(lx + 62, ry + 30, cut(`${m.file}:${m.line}  ${m.text}`, 40), 11, C.dim));
      p.push(text(lx + lw - 16, ry + 14, `Lv.${m.level} · ${humanAge(m.ageDays)}`, 12, TAG_COLOR[m.tag], 'text-anchor="end"'));
      p.push(bar(lx + lw - 136, ry + 22, 120, m.hp / b.hp, TAG_COLOR[m.tag], 6));
    });
  }

  // footer bestiary
  const fy = y0 + bodyH + 16;
  let fx = 28;
  for (const t of Object.keys(SPECIES) as Tag[]) {
    const n = d.totals.byTag[t] ?? 0;
    p.push(spriteSvg(SPECIES[t].name, fx, fy, 2));
    p.push(text(fx + 30, fy + 17, `${n} ${n === 1 ? SPECIES[t].name : SPECIES[t].plural}`, 12, n ? C.text : C.line));
    fx += 130;
  }
  p.push(text(W - 28, fy + 17, d.scannedAt.slice(0, 10), 11, C.dim, 'text-anchor="end"'));
  p.push(`</svg>`);
  return p.join("\n");
}
