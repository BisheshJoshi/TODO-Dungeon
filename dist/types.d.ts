export declare const TAGS: readonly ["TODO", "FIXME", "HACK", "XXX", "BUG"];
export type Tag = (typeof TAGS)[number];
export type Tier = "Whelp" | "Brute" | "Elite" | "Champion" | "Ancient";
/** A raw marker comment found in a file, before it is aged by git. */
export interface Hit {
    file: string;
    line: number;
    tag: Tag;
    text: string;
}
export interface Origin {
    author: string;
    /** Unix seconds when the line was last written. */
    time: number;
    committed: boolean;
}
export interface Monster extends Hit {
    id: string;
    name: string;
    species: string;
    tier: Tier;
    level: number;
    hp: number;
    ageDays: number;
    author: string;
    bornAt: string;
}
export interface Dungeon {
    name: string;
    scannedAt: string;
    monsters: Monster[];
    boss: Monster | null;
    totals: {
        monsters: number;
        levels: number;
        byTag: Record<string, number>;
        byTier: Record<string, number>;
    };
    threat: {
        rank: number;
        title: string;
        blurb: string;
    };
}
export interface Diff {
    slain: Monster[];
    spawned: Monster[];
}
