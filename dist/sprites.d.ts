/** 12x12 pixel sprites. '.' is transparent; other chars map to the palette. */
export declare const SPRITES: Record<string, {
    rows: string[];
    palette: Record<string, string>;
}>;
/** Render a sprite as <rect>s, merging horizontal runs of the same colour. */
export declare function spriteSvg(species: string, x: number, y: number, scale: number): string;
