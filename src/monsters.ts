import { createHash } from "node:crypto";
import type { Dungeon, Hit, Monster, Origin, Tag, Tier } from "./types.js";

export const SPECIES: Record<Tag, { name: string; plural: string; bonusHp: number }> = {
  TODO: { name: "Goblin", plural: "Goblins", bonusHp: 0 },
  FIXME: { name: "Troll", plural: "Trolls", bonusHp: 20 },
  HACK: { name: "Gremlin", plural: "Gremlins", bonusHp: 10 },
  XXX: { name: "Wraith", plural: "Wraiths", bonusHp: 15 },
  BUG: { name: "Spider", plural: "Spiders", bonusHp: 30 },
};

const ADJECTIVES = [
  "Lurking", "Grumpy", "Sneaky", "Feral", "Hungry", "Cursed", "Restless", "Mouldy",
  "Snoring", "Shifty", "Gnarled", "Twitchy", "Brooding", "Rusty", "Hollow", "Smug",
];

const TIERS: { min: number; tier: Tier }[] = [
  { min: 730, tier: "Ancient" },
  { min: 365, tier: "Champion" },
  { min: 90, tier: "Elite" },
  { min: 14, tier: "Brute" },
  { min: 0, tier: "Whelp" },
];

export const THREATS = [
  { min: 0, title: "Cosy Cellar", blurb: "A few critters. Grab a broom." },
  { min: 40, title: "Damp Crypt", blurb: "Something is breeding down here." },
  { min: 150, title: "Haunted Keep", blurb: "Bring torches. And a team." },
  { min: 400, title: "Abyssal Pit", blurb: "The TODOs have founded a civilisation." },
  { min: 1000, title: "The Eternal Backlog", blurb: "Abandon hope, all ye who git pull." },
];

/** Level grows fast at first, then slowly: day 0 = 1, a week ~ 7, a month ~ 11, a year ~ 19. */
export function levelFor(ageDays: number): number {
  const lvl = 1 + Math.floor(Math.log2(1 + Math.max(0, ageDays)) * 2.2);
  return Math.min(99, lvl);
}

export function tierFor(ageDays: number): Tier {
  return TIERS.find((t) => ageDays >= t.min)!.tier;
}

/** Stable identity that survives line moves: file + tag + normalised text. */
export function monsterId(hit: Pick<Hit, "file" | "tag" | "text">): string {
  const norm = hit.text.toLowerCase().replace(/\s+/g, " ").trim();
  return createHash("sha1").update(`${hit.file}\0${hit.tag}\0${norm}`).digest("hex").slice(0, 12);
}

export function spawn(hit: Hit, origin: Origin, now: number): Monster {
  const ageDays = Math.max(0, Math.floor((now - origin.time) / 86400));
  const level = levelFor(ageDays);
  const id = monsterId(hit);
  const sp = SPECIES[hit.tag];
  const tier = tierFor(ageDays);
  const adj = ADJECTIVES[parseInt(id.slice(0, 4), 16) % ADJECTIVES.length];
  const name = tier === "Ancient" ? `${sp.name} the Undying` : `${adj} ${sp.name}`;
  return {
    ...hit,
    id,
    name,
    species: sp.name,
    tier,
    level,
    hp: level * 10 + sp.bonusHp,
    ageDays,
    author: origin.author,
    bornAt: new Date(origin.time * 1000).toISOString(),
  };
}

export function assemble(name: string, monsters: Monster[], now: number): Dungeon {
  const sorted = [...monsters].sort(
    (a, b) => b.level - a.level || b.hp - a.hp || a.file.localeCompare(b.file) || a.line - b.line,
  );
  const byTag: Record<string, number> = {};
  const byTier: Record<string, number> = {};
  let levels = 0;
  for (const m of sorted) {
    byTag[m.tag] = (byTag[m.tag] ?? 0) + 1;
    byTier[m.tier] = (byTier[m.tier] ?? 0) + 1;
    levels += m.level;
  }
  let rank = 0;
  THREATS.forEach((t, i) => {
    if (levels >= t.min) rank = i;
  });
  return {
    name,
    scannedAt: new Date(now * 1000).toISOString(),
    monsters: sorted,
    boss: sorted[0] ?? null,
    totals: { monsters: sorted.length, levels, byTag, byTier },
    threat: { rank, title: THREATS[rank].title, blurb: THREATS[rank].blurb },
  };
}

export function humanAge(days: number): string {
  if (days < 1) return "today";
  if (days < 14) return `${days}d`;
  if (days < 60) return `${Math.floor(days / 7)}w`;
  if (days < 365) return `${Math.floor(days / 30)}mo`;
  const y = days / 365;
  return `${y < 10 ? y.toFixed(1) : Math.floor(y)}y`;
}
