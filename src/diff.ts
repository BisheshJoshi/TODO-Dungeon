import type { Diff, Dungeon } from "./types.js";

/** Compare two scans by monster id. Removed TODOs are "slain", new ones "spawned". */
export function diffDungeons(prev: Dungeon, next: Dungeon): Diff {
  const before = new Map(prev.monsters.map((m) => [m.id, m]));
  const after = new Set(next.monsters.map((m) => m.id));
  return {
    slain: prev.monsters.filter((m) => !after.has(m.id)),
    spawned: next.monsters.filter((m) => !before.has(m.id)),
  };
}
