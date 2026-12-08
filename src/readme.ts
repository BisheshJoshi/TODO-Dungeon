import { humanAge } from "./monsters.js";
import type { Dungeon } from "./types.js";

export const START = "<!-- TODO-DUNGEON:START -->";
export const END = "<!-- TODO-DUNGEON:END -->";

export function markdownBoard(d: Dungeon, opts: { svgPath?: string; top?: number } = {}): string {
  const lines: string[] = [];
  if (opts.svgPath) lines.push(`![TODO Dungeon](${opts.svgPath})`, "");
  lines.push(
    `**Threat: ${d.threat.title}** · ${d.totals.monsters} monsters · ${d.totals.levels} total levels`,
    "",
  );
  if (d.monsters.length) {
    lines.push("| Lv | Monster | Age | Where |", "|---:|---|---|---|");
    for (const m of d.monsters.slice(0, opts.top ?? 5)) {
      const text = m.text.replace(/\|/g, "\\|");
      lines.push(`| ${m.level} | ${m.name} (\`${m.tag}\`) | ${humanAge(m.ageDays)} | \`${m.file}:${m.line}\` ${text} |`);
    }
  } else {
    lines.push("_The dungeon is empty. Legendary._");
  }
  lines.push("", `<sub>Updated ${d.scannedAt.slice(0, 10)} by [TODO Dungeon](https://github.com/BisheshJoshi/TODO-Dungeon)</sub>`);
  return lines.join("\n");
}

/** Replace the block between the markers, or append markers + block at the end. */
export function injectIntoReadme(readme: string, block: string): string {
  const wrapped = `${START}\n${block}\n${END}`;
  const s = readme.indexOf(START);
  const e = readme.indexOf(END);
  if (s !== -1 && e > s) return readme.slice(0, s) + wrapped + readme.slice(e + END.length);
  return readme.replace(/\s*$/, "") + "\n\n" + wrapped + "\n";
}
