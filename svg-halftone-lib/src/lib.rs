mod grid;
mod options;
mod poisson;
mod sampling;
mod svg;

pub use options::{Grid, Options, Shape};
pub use svg::Element;
pub use image;

/// Original single-layer halftone SVG (kept for compatibility).
pub fn create_halftone_svg(options: Options) -> Element {
    let mut img = options.image;

    if options.invert {
        img.invert();
    }
    if let Some(contrast) = options.contrast {
        img = img.adjust_contrast(contrast);
    }

    let image_width = img.width() as f64;
    let image_height = img.height() as f64;

    let image_ratio = image_width / image_height;

    let shape = options.shape;

    let spacing = options.spacing;
    let output_width = options.output_width;
    let output_height = output_width / image_ratio;

    let resolution_ratio = output_width / image_width;

    let mut samples = Vec::new();

    let coords = match options.grid {
        Grid::Rect => grid::rect(output_width, output_height, spacing),
        Grid::Hex => grid::hex(output_width, output_height, spacing),
        Grid::Diamond => grid::diamond(output_width, output_height, spacing),
        Grid::Poisson => poisson::poisson(output_width, output_height, spacing),
    };

    for (x, y) in coords {
        let max_radius = spacing * 0.45;
        let sample = if options.multi_sample {
            sampling::multi_sample_around_point(&img, resolution_ratio, (x, y), max_radius)
        } else {
            sampling::sample_point(&img, resolution_ratio, (x, y))
        };

        let radius = sample * max_radius;

        if radius < 0.08 {
            continue;
        }

        let sample = match shape {
            Shape::Diamond => svg::diamond(x, y, radius),
            Shape::Hex => svg::hex(x, y, radius),
            Shape::Circle => svg::circle(x, y, radius),
        };
        samples.push(sample);
    }

    svg::svg(
        vec![
            ("width", format!("{}mm", output_width)),
            ("height", format!("{}mm", output_height)),
            ("viewBox", format!("0 0 {} {}", output_width, output_height)),
            ("xmlns", "http://www.w3.org/2000/svg".into()),
        ],
        if options.cut_paths {
            svg::cut_paths(samples)
        } else if options.invert {
            svg::black_on_white(samples)
        } else {
            svg::white_on_black(samples)
        },
    )
}

/// Returns only the shape elements (circles/polygons) for a halftone layer,
/// without any SVG wrapper, background rect, or color group.
/// Used by the WASM binding to assemble multi-layer SVGs.
pub fn create_halftone_shapes(options: &Options) -> Vec<Element> {
    let mut img = options.image.clone();

    if options.invert {
        img.invert();
    }
    if let Some(contrast) = options.contrast {
        img = img.adjust_contrast(contrast);
    }

    let image_width = img.width() as f64;
    let image_height = img.height() as f64;
    let image_ratio = image_width / image_height;

    let spacing = options.spacing;
    let output_width = options.output_width;
    let output_height = output_width / image_ratio;
    let resolution_ratio = output_width / image_width;

    let max_radius = spacing * 0.45;
    let shape = options.shape;

    // Use rotated grid if angle is non-zero, otherwise use the standard grid
    let rotated: Vec<(f64, f64)>;
    let coords_iter: Box<dyn Iterator<Item = (f64, f64)>>;

    if options.rotation_angle != 0.0 {
        rotated = grid::rotated_rect(output_width, output_height, spacing, options.rotation_angle);
        coords_iter = Box::new(rotated.into_iter());
    } else {
        coords_iter = match options.grid {
            Grid::Rect => grid::rect(output_width, output_height, spacing),
            Grid::Hex => grid::hex(output_width, output_height, spacing),
            Grid::Diamond => grid::diamond(output_width, output_height, spacing),
            Grid::Poisson => poisson::poisson(output_width, output_height, spacing),
        };
    }

    let mut shapes = Vec::new();

    for (x, y) in coords_iter {
        let sample = if options.multi_sample {
            sampling::multi_sample_around_point(&img, resolution_ratio, (x, y), max_radius)
        } else {
            sampling::sample_point(&img, resolution_ratio, (x, y))
        };

        let radius = sample * max_radius;
        if radius < 0.08 {
            continue;
        }

        let element = match shape {
            Shape::Diamond => svg::diamond(x, y, radius),
            Shape::Hex => svg::hex(x, y, radius),
            Shape::Circle => svg::circle(x, y, radius),
        };
        shapes.push(element);
    }

    shapes
}
