import { type Dungeon, type Hit, type Origin, type Tag } from "./types.js";
export declare const DEFAULT_IGNORES: string[];
export declare function globToRegExp(glob: string): RegExp;
export declare function makeIgnore(globs: string[]): (file: string) => boolean;
export declare function parseLine(line: string): {
    tag: Tag;
    text: string;
} | null;
export declare function findHits(file: string, content: string): Hit[];
/** Parse `git blame --line-porcelain` into final line number -> origin. */
export declare function parseBlame(out: string, now: number): Map<number, Origin>;
export interface ScanOptions {
    cwd?: string;
    ignore?: string[];
    tags?: Tag[];
    name?: string;
    now?: number;
}
export declare function scan(opts?: ScanOptions): Promise<Dungeon>;
