import { SPECIES, humanAge } from "./monsters.js";
import type { Diff, Dungeon, Monster, Tag } from "./types.js";

const useColor = !process.env.NO_COLOR && (process.stdout.isTTY || !!process.env.FORCE_COLOR);
const c = (code: string) => (s: string | number) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
export const color = {
  red: c("31"), green: c("32"), yellow: c("33"), blue: c("34"), magenta: c("35"), cyan: c("36"),
  dim: c("2"), bold: c("1"), gold: c("1;33"),
};

const TAG_COLOR: Record<Tag, (s: string | number) => string> = {
  TODO: color.green, FIXME: color.red, HACK: color.yellow, XXX: color.magenta, BUG: color.cyan,
};

const ICON: Record<string, string> = {
  Goblin: "👺", Troll: "🧌", Gremlin: "👾", Wraith: "👻", Spider: "🕷️",
};

const pad = (s: string, n: number) => (s.length >= n ? s.slice(0, n - 1) + "…" : s + " ".repeat(n - s.length));
const padL = (s: string, n: number) => (s.length >= n ? s : " ".repeat(n - s.length) + s);

function where(m: Monster) {
  return `${m.file}:${m.line}`;
}

export function renderTerminal(d: Dungeon, opts: { top?: number; diff?: Diff } = {}): string {
  const out: string[] = [];
  const top = opts.top ?? 15;
  out.push("");
  out.push(`  ${color.gold("⚔  TODO DUNGEON")}  ${color.dim("·")}  ${color.bold(d.name)}`);
  out.push(
    `  Threat: ${color.red(d.threat.title.toUpperCase())}  ${color.dim(d.threat.blurb)}`,
  );
  out.push(
    `  Monsters: ${color.bold(d.totals.monsters)}   Total levels: ${color.bold(d.totals.levels)}`,
  );

  if (opts.diff) {
    const { slain, spawned } = opts.diff;
    const xp = slain.reduce((a, m) => a + m.hp, 0);
    out.push(
      `  Since last run: ${color.green(`${slain.length} slain (+${xp} XP)`)}  ${color.red(`${spawned.length} spawned`)}`,
    );
  }

  if (!d.boss) {
    out.push("");
    out.push(`  ${color.green("The dungeon is empty. You are a legend. 🏆")}`);
    out.push("");
    return out.join("\n");
  }

  const b = d.boss;
  out.push("");
  out.push(
    `  👑 ${color.gold("BOSS")}  Lv.${b.level} ${color.bold(b.name)} ${color.dim(`(${b.tag}, ${humanAge(b.ageDays)} old, ${b.hp} HP)`)}`,
  );
  out.push(`     ${color.blue(where(b))}  "${b.text}"`);
  out.push(`     ${color.dim(`summoned by ${b.author}`)}`);
  out.push("");
  out.push(color.dim(`  ${padL("LV", 3)}  ${pad("MONSTER", 22)} ${pad("AGE", 6)} ${pad("WHERE", 34)} NOTE`));

  for (const m of d.monsters.slice(0, top)) {
    const icon = ICON[m.species] ?? "•";
    out.push(
      `  ${padL(String(m.level), 3)}  ${icon} ${TAG_COLOR[m.tag](pad(m.name, 20))} ${pad(humanAge(m.ageDays), 6)} ${color.blue(pad(where(m), 34))} ${color.dim(m.text.slice(0, 50))}`,
    );
  }
  if (d.monsters.length > top) {
    out.push(color.dim(`  ...and ${d.monsters.length - top} more lurking in the dark (use --all)`));
  }

  out.push("");
  const bestiary = (Object.keys(SPECIES) as Tag[])
    .filter((t) => d.totals.byTag[t])
    .map((t) => `${d.totals.byTag[t]} ${d.totals.byTag[t] === 1 ? SPECIES[t].name : SPECIES[t].plural}`)
    .join(" · ");
  out.push(`  ${color.dim("Bestiary:")} ${bestiary}`);
  out.push("");
  return out.join("\n");
}
