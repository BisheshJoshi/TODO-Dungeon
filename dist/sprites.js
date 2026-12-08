/** 12x12 pixel sprites. '.' is transparent; other chars map to the palette. */
export const SPRITES = {
    Goblin: {
        palette: { a: "#5fbf4f", b: "#3b7a33", w: "#ffffff", k: "#111118" },
        rows: [
            "............",
            "a..........a",
            "aa.aaaaaa.aa",
            ".aaaaaaaaaa.",
            "..awkaawka..",
            "..aaaaaaaa..",
            "..abwbwbba..",
            "...aaaaaa...",
            "..bbbbbbbb..",
            ".ab.bbbb.ba.",
            "...bb..bb...",
            "...bb..bb...",
        ],
    },
    Troll: {
        palette: { a: "#8e7cc3", b: "#5b4a8a", w: "#ffffff", k: "#111118" },
        rows: [
            "...aaaaaa...",
            "..aaaaaaaa..",
            ".aawkaawkaa.",
            ".aaaaaaaaaa.",
            ".awaaaaaawa.",
            ".aabbbbbbaa.",
            "aaaaaaaaaaaa",
            "a.aaaaaaaa.a",
            "a.aaaaaaaa.a",
            "..aaaaaaaa..",
            "..aa....aa..",
            ".bbb....bbb.",
        ],
    },
    Gremlin: {
        palette: { a: "#f4b942", b: "#b8860b", w: "#ffffff", k: "#111118", r: "#e63946" },
        rows: [
            "a..........a",
            "aa........aa",
            "aaa.aaaa.aaa",
            ".aaaaaaaaaa.",
            "..awwaawwa..",
            "..akwaakwa..",
            "...aaaaaa...",
            "...arrrra...",
            "....aaaa....",
            "...bbbbbb...",
            "...b.bb.b...",
            "..bb....bb..",
        ],
    },
    Wraith: {
        palette: { a: "#c0caf5", b: "#7a83b0", k: "#1d1d2c" },
        rows: [
            "....aaaa....",
            "..aaaaaaaa..",
            ".aaaaaaaaaa.",
            ".aakkaakkaa.",
            ".aakkaakkaa.",
            ".aaaaaaaaaa.",
            "aaaaakkaaaaa",
            "aaaaaaaaaaaa",
            "abaaaaaaaaba",
            "aaaaaaaaaaaa",
            "aa.aaa.aaa.a",
            "a...a...a...",
        ],
    },
    Spider: {
        palette: { a: "#3d3f58", b: "#a9b1d6", r: "#e63946" },
        rows: [
            "............",
            "b..........b",
            ".b..aaaa..b.",
            "..baaaaaab..",
            "bbbaraarabbb",
            "...aaaaaa...",
            "bbbaaaaaabbb",
            "...aaaaaa...",
            "..baaaaaab..",
            ".b..aaaa..b.",
            "b..........b",
            "............",
        ],
    },
};
/** Render a sprite as <rect>s, merging horizontal runs of the same colour. */
export function spriteSvg(species, x, y, scale) {
    const s = SPRITES[species] ?? SPRITES.Goblin;
    const out = [];
    s.rows.forEach((row, ry) => {
        let rx = 0;
        while (rx < row.length) {
            const ch = row[rx];
            let len = 1;
            while (row[rx + len] === ch)
                len++;
            if (ch !== "." && s.palette[ch]) {
                out.push(`<rect x="${x + rx * scale}" y="${y + ry * scale}" width="${len * scale}" height="${scale}" fill="${s.palette[ch]}"/>`);
            }
            rx += len;
        }
    });
    return out.join("");
}
