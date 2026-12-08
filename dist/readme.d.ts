import type { Dungeon } from "./types.js";
export declare const START = "<!-- TODO-DUNGEON:START -->";
export declare const END = "<!-- TODO-DUNGEON:END -->";
export declare function markdownBoard(d: Dungeon, opts?: {
    svgPath?: string;
    top?: number;
}): string;
/** Replace the block between the markers, or append markers + block at the end. */
export declare function injectIntoReadme(readme: string, block: string): string;
