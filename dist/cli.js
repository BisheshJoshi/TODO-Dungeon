#!/usr/bin/env node
import { existsSync, promises as fs } from "node:fs";
import path from "node:path";
import { diffDungeons } from "./diff.js";
import { injectIntoReadme, markdownBoard } from "./readme.js";
import { scan } from "./scan.js";
import { renderSvg } from "./svg.js";
import { color, renderTerminal } from "./terminal.js";
import { TAGS } from "./types.js";
const HELP = `
  ⚔  todo-dungeon — your TODOs are monsters now

  Usage: todo-dungeon [dir] [options]

  Display
    --top <n>            rows to show (default 15)
    --all                show every monster
    --json [file]        JSON to stdout, or to a file

  Artifacts
    --svg <file>         write the pixel-art boss board (SVG)
    --readme <file>      put a board between <!-- TODO-DUNGEON:START/END --> markers
    --markdown <file>    append a markdown board (great with $GITHUB_STEP_SUMMARY)
    --save <file>        save a snapshot of this scan
    --since <file>       compare to an older snapshot: who got slain, what spawned

  Filters
    --ignore <glob>      skip files (repeatable), e.g. --ignore "docs/**"
    --tags <list>        only these tags, e.g. --tags TODO,FIXME
    --name <name>        dungeon name (default: folder name)

  CI gates (exit 1 when broken)
    --max-level <n>      fail if any monster is above level n
    --max-monsters <n>   fail if there are more than n monsters

  Config: optional .tododungeon.json in the scanned dir: {"ignore": [], "tags": []}
`;
function parseArgs(argv) {
    const a = { dir: ".", top: 15, ignore: [] };
    const need = (i, flag) => {
        const v = argv[i + 1];
        if (v === undefined || v.startsWith("--"))
            throw new Error(`${flag} needs a value`);
        return v;
    };
    const num = (v, flag) => {
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0)
            throw new Error(`${flag} needs a number`);
        return n;
    };
    for (let i = 0; i < argv.length; i++) {
        const f = argv[i];
        switch (f) {
            case "-h":
            case "--help":
                console.log(HELP);
                process.exit(0);
            case "-v":
            case "--version":
                console.log("0.1.0");
                process.exit(0);
            case "--top":
                a.top = num(need(i, f), f);
                i++;
                break;
            case "--all":
                a.top = Infinity;
                break;
            case "--json": {
                const v = argv[i + 1];
                if (v && !v.startsWith("--")) {
                    a.json = v;
                    i++;
                }
                else
                    a.json = true;
                break;
            }
            case "--svg":
                a.svg = need(i, f);
                i++;
                break;
            case "--readme":
                a.readme = need(i, f);
                i++;
                break;
            case "--markdown":
                a.markdown = need(i, f);
                i++;
                break;
            case "--save":
                a.save = need(i, f);
                i++;
                break;
            case "--since":
                a.since = need(i, f);
                i++;
                break;
            case "--ignore":
                a.ignore.push(need(i, f));
                i++;
                break;
            case "--name":
                a.name = need(i, f);
                i++;
                break;
            case "--tags": {
                const tags = need(i, f).split(",").map((t) => t.trim().toUpperCase());
                const bad = tags.filter((t) => !TAGS.includes(t));
                if (bad.length)
                    throw new Error(`unknown tag(s): ${bad.join(", ")}. Known: ${TAGS.join(", ")}`);
                a.tags = tags;
                i++;
                break;
            }
            case "--max-level":
                a.maxLevel = num(need(i, f), f);
                i++;
                break;
            case "--max-monsters":
                a.maxMonsters = num(need(i, f), f);
                i++;
                break;
            default:
                if (f.startsWith("-"))
                    throw new Error(`unknown option ${f} (try --help)`);
                a.dir = f;
        }
    }
    return a;
}
async function readConfig(dir) {
    const p = path.join(dir, ".tododungeon.json");
    if (!existsSync(p))
        return {};
    return JSON.parse(await fs.readFile(p, "utf8"));
}
async function write(file, content) {
    await fs.mkdir(path.dirname(path.resolve(file)), { recursive: true });
    await fs.writeFile(file, content);
}
async function main() {
    const args = parseArgs(process.argv.slice(2));
    const cfg = await readConfig(args.dir);
    const dungeon = await scan({
        cwd: args.dir,
        ignore: [...(cfg.ignore ?? []), ...args.ignore],
        tags: args.tags ?? cfg.tags,
        name: args.name,
    });
    let diff;
    if (args.since && existsSync(args.since)) {
        const prev = JSON.parse(await fs.readFile(args.since, "utf8"));
        diff = diffDungeons(prev, dungeon);
    }
    if (args.json === true) {
        console.log(JSON.stringify(diff ? { ...dungeon, diff } : dungeon, null, 2));
    }
    else {
        console.log(renderTerminal(dungeon, { top: args.top, diff }));
        if (args.json)
            await write(args.json, JSON.stringify(dungeon, null, 2));
    }
    if (args.markdown)
        await fs.appendFile(args.markdown, markdownBoard(dungeon, { top: 10 }) + "\n");
    if (args.save)
        await write(args.save, JSON.stringify(dungeon, null, 2));
    if (args.svg)
        await write(args.svg, renderSvg(dungeon));
    if (args.readme) {
        const old = existsSync(args.readme) ? await fs.readFile(args.readme, "utf8") : "";
        const svgRel = args.svg
            ? path.relative(path.dirname(path.resolve(args.readme)), path.resolve(args.svg)).split(path.sep).join("/")
            : undefined;
        await write(args.readme, injectIntoReadme(old, markdownBoard(dungeon, { svgPath: svgRel })));
    }
    const log = (s) => console.error(s);
    let failed = false;
    if (args.maxLevel !== undefined) {
        const over = dungeon.monsters.filter((m) => m.level > args.maxLevel);
        if (over.length) {
            failed = true;
            log(color.red(`  ✖ ${over.length} monster(s) above level ${args.maxLevel}. Slay them before they breed:`));
            for (const m of over.slice(0, 10))
                log(`    Lv.${m.level} ${m.name}  ${m.file}:${m.line}`);
        }
    }
    if (args.maxMonsters !== undefined && dungeon.totals.monsters > args.maxMonsters) {
        failed = true;
        log(color.red(`  ✖ ${dungeon.totals.monsters} monsters roam here, the limit is ${args.maxMonsters}.`));
    }
    if (failed)
        process.exitCode = 1;
}
main().catch((e) => {
    console.error(color.red(`todo-dungeon: ${e.message}`));
    process.exit(2);
});
