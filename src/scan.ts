import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { assemble, spawn } from "./monsters.js";
import { TAGS, type Dungeon, type Hit, type Monster, type Origin, type Tag } from "./types.js";

const run = promisify(execFile);
const MAX_FILE_BYTES = 1_000_000;

/**
 * A marker only counts when it sits right after a comment opener, so strings
 * like "TODO list" in code are left alone. URLs (http://) are skipped by the
 * lookbehind on ':'.
 */
const MARKER = new RegExp(
  String.raw`(?<![\w:"'\x60])(?:\/\/+|#+|\/\*+|<!--|--|;+|%+|\*|\{-|\(\*)\s*@?(` +
    TAGS.join("|") +
    String.raw`)(?![\w-])(?:\s*\([^)]*\))?\s*[:\-–—]?\s*(.*)$`,
);

export const DEFAULT_IGNORES = [
  "**/node_modules/**", "**/.git/**", "**/dist/**", "**/build/**", "**/vendor/**", "**/coverage/**",
  "**/*.min.*", "**/*.map", "**/*.lock", "**/package-lock.json", "**/pnpm-lock.yaml",
  "**/*.svg", "**/*.png", "**/*.jpg", "**/*.jpeg", "**/*.gif", "**/*.ico", "**/*.webp",
  "**/*.pdf", "**/*.woff", "**/*.woff2", "**/*.ttf", "**/*.zip", "**/*.gz",
  "**/CHANGELOG*",
];

export function globToRegExp(glob: string): RegExp {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        // "**/" matches zero or more directories
        if (glob[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

export function makeIgnore(globs: string[]): (file: string) => boolean {
  const res = globs.map((g) => (g.includes("/") ? globToRegExp(g) : globToRegExp(`**/${g}`)));
  return (file) => res.some((r) => r.test(file));
}

export function parseLine(line: string): { tag: Tag; text: string } | null {
  const m = MARKER.exec(line);
  if (!m) return null;
  let text = m[2]
    .replace(/\s*(\*\/|-->|-\}|\*\))\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) text = "(no description. how mysterious)";
  if (text.length > 140) text = text.slice(0, 137) + "...";
  return { tag: m[1] as Tag, text };
}

export function findHits(file: string, content: string): Hit[] {
  const hits: Hit[] = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const p = parseLine(lines[i]);
    if (p) hits.push({ file, line: i + 1, ...p });
  }
  return hits;
}

/** Parse `git blame --line-porcelain` into final line number -> origin. */
export function parseBlame(out: string, now: number): Map<number, Origin> {
  const map = new Map<number, Origin>();
  const lines = out.split("\n");
  let cur: { line: number; sha: string; author: string; time: number } | null = null;
  for (const l of lines) {
    const head = /^([0-9a-f]{40}) \d+ (\d+)/.exec(l);
    if (head) {
      cur = { sha: head[1], line: Number(head[2]), author: "unknown", time: now };
    } else if (cur && l.startsWith("author ")) cur.author = l.slice(7);
    else if (cur && l.startsWith("author-time ")) cur.time = Number(l.slice(12));
    else if (cur && l.startsWith("\t")) {
      const committed = !/^0{40}$/.test(cur.sha);
      map.set(cur.line, {
        author: committed ? cur.author : "you (uncommitted)",
        time: committed ? cur.time : now,
        committed,
      });
      cur = null;
    }
  }
  return map;
}

async function git(cwd: string, args: string[]): Promise<string> {
  const { stdout } = await run("git", args, { cwd, maxBuffer: 256 * 1024 * 1024 });
  return stdout;
}

async function isGitRepo(cwd: string): Promise<boolean> {
  try {
    return (await git(cwd, ["rev-parse", "--is-inside-work-tree"])).trim() === "true";
  } catch {
    return false;
  }
}

async function walk(root: string, rel = ""): Promise<string[]> {
  const out: string[] = [];
  for (const e of await fs.readdir(path.join(root, rel), { withFileTypes: true })) {
    if (e.name === ".git" || e.name === "node_modules") continue;
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await walk(root, p)));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

export interface ScanOptions {
  cwd?: string;
  ignore?: string[];
  tags?: Tag[];
  name?: string;
  now?: number;
}

export async function scan(opts: ScanOptions = {}): Promise<Dungeon> {
  const cwd = path.resolve(opts.cwd ?? process.cwd());
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  const ignored = makeIgnore([...DEFAULT_IGNORES, ...(opts.ignore ?? [])]);
  const wanted = new Set<Tag>(opts.tags?.length ? opts.tags : TAGS);
  const inGit = await isGitRepo(cwd);

  const files = (
    inGit
      ? (await git(cwd, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"])).split("\0")
      : await walk(cwd)
  ).filter((f) => f && !ignored(f));

  const perFile = await pool(files, 16, async (file) => {
    const abs = path.join(cwd, file);
    let buf: Buffer;
    try {
      const st = await fs.stat(abs);
      if (!st.isFile() || st.size > MAX_FILE_BYTES) return [];
      buf = await fs.readFile(abs);
    } catch {
      return [];
    }
    if (buf.subarray(0, 8000).includes(0)) return []; // binary
    const hits = findHits(file, buf.toString("utf8")).filter((h) => wanted.has(h.tag));
    if (!hits.length) return [];

    let origins = new Map<number, Origin>();
    if (inGit) {
      try {
        origins = parseBlame(await git(cwd, ["blame", "--line-porcelain", "-w", "-M", "--", file]), now);
      } catch {
        /* untracked file: treat as freshly spawned */
      }
    }
    const fallback: Origin = inGit
      ? { author: "you (uncommitted)", time: now, committed: false }
      : { author: "unknown", time: Math.floor((await fs.stat(abs)).mtimeMs / 1000), committed: false };
    return hits.map((h): Monster => spawn(h, origins.get(h.line) ?? fallback, now));
  });

  return assemble(opts.name ?? path.basename(cwd), perFile.flat(), now);
}
