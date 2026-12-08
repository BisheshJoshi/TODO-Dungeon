import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseLine, findHits, parseBlame, levelFor, tierFor, monsterId, makeIgnore,
  injectIntoReadme, diffDungeons, scan, renderSvg, renderTerminal, START, END,
} from "../dist/index.js";
import { START as S2 } from "../dist/readme.js";

test("parseLine finds markers after comment openers", () => {
  assert.deepEqual(parseLine("  // TODO: fix this"), { tag: "TODO", text: "fix this" });
  assert.deepEqual(parseLine("# FIXME handle errors"), { tag: "FIXME", text: "handle errors" });
  assert.deepEqual(parseLine("/* HACK(ana): temp */"), { tag: "HACK", text: "temp" });
  assert.deepEqual(parseLine("<!-- XXX remove -->"), { tag: "XXX", text: "remove" });
  assert.deepEqual(parseLine("-- BUG: sql thing"), { tag: "BUG", text: "sql thing" });
  assert.deepEqual(parseLine(" * TODO - docblock item"), { tag: "TODO", text: "docblock item" });
  assert.equal(parseLine("// TODO").text, "(no description. how mysterious)");
});

test("parseLine ignores things that are not comments", () => {
  assert.equal(parseLine('const s = "TODO list";'), null);
  assert.equal(parseLine('fetch("http://x.com/TODO")'), null);
  assert.equal(parseLine('const t = "// TODO: in a string";'), null);
  assert.equal(parseLine("// todo lowercase is not shouting"), null);
  assert.equal(parseLine("// TODOS are plural"), null);
  assert.equal(parseLine(`${S2}`), null);
});

test("findHits reports 1-based line numbers", () => {
  const hits = findHits("a.ts", "x\n// TODO one\ny\n# FIXME two");
  assert.deepEqual(hits.map((h) => [h.line, h.tag]), [[2, "TODO"], [4, "FIXME"]]);
});

test("levels and tiers grow with age", () => {
  assert.equal(levelFor(0), 1);
  assert.ok(levelFor(7) < levelFor(30));
  assert.ok(levelFor(30) < levelFor(365));
  assert.ok(levelFor(100000) <= 99);
  assert.equal(tierFor(0), "Whelp");
  assert.equal(tierFor(20), "Brute");
  assert.equal(tierFor(800), "Ancient");
});

test("monsterId survives line moves and whitespace", () => {
  const a = monsterId({ file: "a.ts", tag: "TODO", text: "Fix  it" });
  const b = monsterId({ file: "a.ts", tag: "TODO", text: "fix it" });
  assert.equal(a, b);
  assert.notEqual(a, monsterId({ file: "b.ts", tag: "TODO", text: "fix it" }));
});

test("ignore globs", () => {
  const ig = makeIgnore(["docs/**", "*.snap", "**/fixtures/**"]);
  assert.ok(ig("docs/a/b.md"));
  assert.ok(ig("src/x.snap"));
  assert.ok(ig("test/fixtures/a.ts"));
  assert.ok(!ig("src/docs.ts"));
});

test("parseBlame reads porcelain and uncommitted lines", () => {
  const sha = "a".repeat(40);
  const zero = "0".repeat(40);
  const out = [
    `${sha} 1 1 1`, "author Ada", "author-time 1600000000", "\t// TODO x",
    `${zero} 2 2 1`, "author Not Committed Yet", "author-time 1700000000", "\t// TODO y",
  ].join("\n");
  const m = parseBlame(out, 1800000000);
  assert.deepEqual(m.get(1), { author: "Ada", time: 1600000000, committed: true });
  assert.equal(m.get(2).committed, false);
  assert.equal(m.get(2).time, 1800000000);
});

test("injectIntoReadme replaces between markers, or appends", () => {
  const appended = injectIntoReadme("# Hi\n", "board");
  assert.match(appended, /# Hi\n\n<!-- TODO-DUNGEON:START -->\nboard\n<!-- TODO-DUNGEON:END -->/);
  const replaced = injectIntoReadme(appended + "\nfooter", "new");
  assert.ok(replaced.includes(`${START}\nnew\n${END}`));
  assert.ok(!replaced.includes("board"));
  assert.ok(replaced.endsWith("footer"));
});

function gitRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "tdd-"));
  const g = (args, date) =>
    execFileSync("git", args, {
      cwd: dir,
      env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
    });
  g(["init", "-q"]);
  g(["config", "user.email", "t@t.t"]);
  g(["config", "user.name", "Tester"]);
  mkdirSync(path.join(dir, "src"));
  writeFileSync(path.join(dir, "src/old.ts"), "// FIXME: ancient evil\n");
  g(["add", "-A"]);
  g(["commit", "-qm", "old"], "2020-01-01T00:00:00Z");
  writeFileSync(path.join(dir, "src/new.py"), "x = 1\n# TODO: fresh one\n");
  g(["add", "-A"]);
  g(["commit", "-qm", "new"], "2026-12-01T00:00:00Z");
  writeFileSync(path.join(dir, "src/wip.ts"), "// HACK: not committed\n");
  mkdirSync(path.join(dir, "node_modules"));
  writeFileSync(path.join(dir, "node_modules/x.js"), "// TODO: not mine\n");
  return dir;
}

test("scan ages monsters with git blame", async () => {
  const dir = gitRepo();
  const now = Date.parse("2026-12-08T00:00:00Z") / 1000;
  const d = await scan({ cwd: dir, now, name: "fixture" });
  assert.equal(d.totals.monsters, 3);
  assert.equal(d.boss.tag, "FIXME");
  assert.equal(d.boss.author, "Tester");
  assert.equal(d.boss.tier, "Ancient");
  const fresh = d.monsters.find((m) => m.tag === "TODO");
  assert.equal(fresh.ageDays, 7);
  assert.equal(fresh.line, 2);
  const wip = d.monsters.find((m) => m.tag === "HACK");
  assert.equal(wip.level, 1);

  const only = await scan({ cwd: dir, now, tags: ["TODO"] });
  assert.equal(only.totals.monsters, 1);
  const ign = await scan({ cwd: dir, now, ignore: ["*.py"] });
  assert.equal(ign.totals.monsters, 2);

  // slaying
  writeFileSync(path.join(dir, "src/old.ts"), "// fixed!\n");
  const after = await scan({ cwd: dir, now });
  const diff = diffDungeons(d, after);
  assert.equal(diff.slain.length, 1);
  assert.equal(diff.slain[0].tag, "FIXME");
  assert.equal(diff.spawned.length, 0);
});

test("renderers produce output for full and empty dungeons", async () => {
  const dir = gitRepo();
  const d = await scan({ cwd: dir });
  const svg = renderSvg(d);
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  assert.ok(svg.includes("BOSS"));
  assert.ok(renderTerminal(d).includes("TODO DUNGEON"));
  const empty = { ...d, monsters: [], boss: null, totals: { ...d.totals, monsters: 0, byTag: {} } };
  assert.ok(renderSvg(empty).includes("empty"));
  assert.ok(renderTerminal(empty).includes("empty"));
});

test("CLI gates exit with code 1", () => {
  const dir = gitRepo();
  const cli = path.resolve("dist/cli.js");
  const svgOut = path.join(dir, "board.svg");
  execFileSync("node", [cli, dir, "--svg", svgOut]);
  assert.ok(readFileSync(svgOut, "utf8").startsWith("<svg"));
  assert.throws(() => execFileSync("node", [cli, dir, "--max-monsters", "1"], { stdio: "pipe" }), (e) => e.status === 1);
  assert.throws(() => execFileSync("node", [cli, "--nope"], { stdio: "pipe" }), (e) => e.status === 2);
});
