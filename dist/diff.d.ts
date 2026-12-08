import type { Diff, Dungeon } from "./types.js";
/** Compare two scans by monster id. Removed TODOs are "slain", new ones "spawned". */
export declare function diffDungeons(prev: Dungeon, next: Dungeon): Diff;
