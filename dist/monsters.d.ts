import type { Dungeon, Hit, Monster, Origin, Tag, Tier } from "./types.js";
export declare const SPECIES: Record<Tag, {
    name: string;
    plural: string;
    bonusHp: number;
}>;
export declare const THREATS: {
    min: number;
    title: string;
    blurb: string;
}[];
/** Level grows fast at first, then slowly: day 0 = 1, a week ~ 7, a month ~ 11, a year ~ 19. */
export declare function levelFor(ageDays: number): number;
export declare function tierFor(ageDays: number): Tier;
/** Stable identity that survives line moves: file + tag + normalised text. */
export declare function monsterId(hit: Pick<Hit, "file" | "tag" | "text">): string;
export declare function spawn(hit: Hit, origin: Origin, now: number): Monster;
export declare function assemble(name: string, monsters: Monster[], now: number): Dungeon;
export declare function humanAge(days: number): string;
