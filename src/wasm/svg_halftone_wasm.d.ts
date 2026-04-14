/* tslint:disable */
/* eslint-disable */

export function init_panic_hook(): void;

/**
 * Convert a raster image (provided as raw RGBA pixel bytes from the browser Canvas API)
 * into a three-layer halftone SVG.
 *
 * # Parameters
 * - `rgba_pixels`: raw RGBA pixel data from `ctx.getImageData().data`
 * - `width` / `height`: image dimensions in pixels
 * - `spacing`: dot grid pitch in pixels (e.g. 8.0)
 * - `dark_threshold`: upper brightness bound for the dark layer (0–255, default 85)
 * - `mid_threshold`: upper brightness bound for the mid layer (0–255, default 170)
 * - `dark_color` / `mid_color` / `light_color`: CSS color strings for each layer
 * - `background_color`: SVG background fill color
 * - `dark_angle` / `mid_angle` / `light_angle`: screen angle in degrees for each layer
 *
 * Returns a complete SVG string, or `None` if the input is invalid.
 */
export function process_image(rgba_pixels: Uint8Array, width: number, height: number, spacing: number, dark_threshold: number, mid_threshold: number, dark_color: string, mid_color: string, light_color: string, background_color: string, dark_angle: number, mid_angle: number, light_angle: number): string | undefined;
