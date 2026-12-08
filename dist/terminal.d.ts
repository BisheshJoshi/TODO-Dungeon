import type { Diff, Dungeon } from "./types.js";
export declare const color: {
    red: (s: string | number) => string;
    green: (s: string | number) => string;
    yellow: (s: string | number) => string;
    blue: (s: string | number) => string;
    magenta: (s: string | number) => string;
    cyan: (s: string | number) => string;
    dim: (s: string | number) => string;
    bold: (s: string | number) => string;
    gold: (s: string | number) => string;
};
export declare function renderTerminal(d: Dungeon, opts?: {
    top?: number;
    diff?: Diff;
}): string;
