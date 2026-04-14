use wasm_bindgen::prelude::*;
use svg_halftone_lib::{create_halftone_shapes, image, Grid, Options, Shape};

#[wasm_bindgen(start)]
pub fn init_panic_hook() {
    console_error_panic_hook::set_once();
}

/// Convert a raster image (provided as raw RGBA pixel bytes from the browser Canvas API)
/// into a three-layer halftone SVG.
///
/// # Parameters
/// - `rgba_pixels`: raw RGBA pixel data from `ctx.getImageData().data`
/// - `width` / `height`: image dimensions in pixels
/// - `spacing`: dot grid pitch in pixels (e.g. 8.0)
/// - `dark_threshold`: upper brightness bound for the dark layer (0–255, default 85)
/// - `mid_threshold`: upper brightness bound for the mid layer (0–255, default 170)
/// - `dark_color` / `mid_color` / `light_color`: CSS color strings for each layer
/// - `background_color`: SVG background fill color
/// - `dark_angle` / `mid_angle` / `light_angle`: screen angle in degrees for each layer
///
/// Returns a complete SVG string, or `None` if the input is invalid.
#[wasm_bindgen]
pub fn process_image(
    rgba_pixels: &[u8],
    width: u32,
    height: u32,
    spacing: f64,
    dark_threshold: u8,
    mid_threshold: u8,
    dark_color: &str,
    mid_color: &str,
    light_color: &str,
    background_color: &str,
    dark_angle: f64,
    mid_angle: f64,
    light_angle: f64,
) -> Option<String> {
    let pixel_count = (width * height) as usize;
    if rgba_pixels.len() < pixel_count * 4 {
        return None;
    }

    // ── 1. Convert RGBA → grayscale ──────────────────────────────────────────
    let mut gray = vec![0u8; pixel_count];
    for i in 0..pixel_count {
        let r = rgba_pixels[i * 4] as f64;
        let g = rgba_pixels[i * 4 + 1] as f64;
        let b = rgba_pixels[i * 4 + 2] as f64;
        gray[i] = (0.299 * r + 0.587 * g + 0.114 * b).round() as u8;
    }

    let output_width = width as f64;
    let output_height = height as f64;

    // ── 2. Build per-layer Luma images ───────────────────────────────────────
    // The halftone library maps luma=1 (white) → big dot, luma=0 (black) → no dot.
    // We construct each layer so that pixels "belonging" to that layer map to
    // luma values where 1.0 = maximum darkness in that layer = biggest dot.

    let dark_img = make_dark_layer(&gray, width, height, dark_threshold)?;
    let mid_img = make_mid_layer(&gray, width, height, dark_threshold, mid_threshold)?;
    let light_img = make_light_layer(&gray, width, height, mid_threshold)?;

    // ── 3. Generate shapes for each layer ────────────────────────────────────
    let dark_shapes = create_halftone_shapes(&Options {
        image: dark_img,
        output_width,
        spacing,
        shape: Shape::Circle,
        grid: Grid::Rect,
        invert: false,
        cut_paths: false,
        contrast: None,
        multi_sample: false,
        rotation_angle: dark_angle,
    });

    let mid_shapes = create_halftone_shapes(&Options {
        image: mid_img,
        output_width,
        spacing,
        shape: Shape::Circle,
        grid: Grid::Rect,
        invert: false,
        cut_paths: false,
        contrast: None,
        multi_sample: false,
        rotation_angle: mid_angle,
    });

    let light_shapes = create_halftone_shapes(&Options {
        image: light_img,
        output_width,
        spacing,
        shape: Shape::Circle,
        grid: Grid::Rect,
        invert: false,
        cut_paths: false,
        contrast: None,
        multi_sample: false,
        rotation_angle: light_angle,
    });

    // ── 4. Assemble final SVG ─────────────────────────────────────────────────
    let dark_str: String = dark_shapes.iter().map(|e| e.to_string()).collect();
    let mid_str: String = mid_shapes.iter().map(|e| e.to_string()).collect();
    let light_str: String = light_shapes.iter().map(|e| e.to_string()).collect();

    let svg = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="{bg}"/>
<g fill="{dc}">{dark}</g>
<g fill="{mc}">{mid}</g>
<g fill="{lc}">{light}</g>
</svg>"#,
        w = output_width,
        h = output_height,
        bg = background_color,
        dc = dark_color,
        mc = mid_color,
        lc = light_color,
        dark = dark_str,
        mid = mid_str,
        light = light_str,
    );

    Some(svg)
}

// ── Layer image helpers ───────────────────────────────────────────────────────

/// Dark layer: pixels with brightness in [0, dark_threshold].
/// Darkest pixel (0) → luma 1.0 (biggest dot); threshold boundary → luma 0.0 (no dot).
fn make_dark_layer(
    gray: &[u8],
    width: u32,
    height: u32,
    dark_threshold: u8,
) -> Option<image::DynamicImage> {
    let dt = dark_threshold as f64;
    let pixels: Vec<u8> = gray
        .iter()
        .map(|&g| {
            let g = g as f64;
            if g <= dt && dt > 0.0 {
                (255.0 * (1.0 - g / dt)) as u8
            } else {
                0
            }
        })
        .collect();
    luma_to_dynamic(pixels, width, height)
}

/// Mid layer: pixels with brightness in (dark_threshold, mid_threshold].
/// Just past dark threshold → luma 1.0; mid threshold boundary → luma 0.0.
fn make_mid_layer(
    gray: &[u8],
    width: u32,
    height: u32,
    dark_threshold: u8,
    mid_threshold: u8,
) -> Option<image::DynamicImage> {
    let dt = dark_threshold as f64;
    let mt = mid_threshold as f64;
    let range = mt - dt;
    if range <= 0.0 {
        return luma_to_dynamic(vec![0u8; gray.len()], width, height);
    }
    let pixels: Vec<u8> = gray
        .iter()
        .map(|&g| {
            let g = g as f64;
            if g > dt && g <= mt {
                let t = (g - dt) / range; // 0 at dt+1, 1 at mt
                (255.0 * (1.0 - t)) as u8
            } else {
                0
            }
        })
        .collect();
    luma_to_dynamic(pixels, width, height)
}

/// Light layer: pixels with brightness in (mid_threshold, 255].
/// Just past mid threshold → luma 1.0; 255 → luma 0.0.
/// (White dots appear in transitional "light" areas, not in pure white.)
fn make_light_layer(
    gray: &[u8],
    width: u32,
    height: u32,
    mid_threshold: u8,
) -> Option<image::DynamicImage> {
    let mt = mid_threshold as f64;
    let range = 255.0 - mt;
    if range <= 0.0 {
        return luma_to_dynamic(vec![0u8; gray.len()], width, height);
    }
    let pixels: Vec<u8> = gray
        .iter()
        .map(|&g| {
            let g = g as f64;
            if g > mt {
                let t = (g - mt) / range; // 0 at mt+1, 1 at 255
                (255.0 * (1.0 - t)) as u8
            } else {
                0
            }
        })
        .collect();
    luma_to_dynamic(pixels, width, height)
}

fn luma_to_dynamic(pixels: Vec<u8>, width: u32, height: u32) -> Option<image::DynamicImage> {
    let gray_img = image::GrayImage::from_vec(width, height, pixels)?;
    Some(image::DynamicImage::ImageLuma8(gray_img))
}
