use super::{compare_text, format_json, split_diff_lines, timestamp_result, tools, Failure};
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use image::DynamicImage;
use serde_json::{json, Value};
use std::{cell::RefCell, sync::atomic::AtomicBool};
use wasm_bindgen::prelude::*;

const MAX_INPUT_BYTES: usize = 1024 * 1024;

struct OpenImage {
    name: String,
    original: DynamicImage,
    edited: Option<DynamicImage>,
}

thread_local! {
    static IMAGE: RefCell<Option<OpenImage>> = const { RefCell::new(None) };
}

#[wasm_bindgen]
pub fn open_image(name: &str, bytes: &[u8]) -> String {
    let result = (|| {
        if bytes.len() > 32 * MAX_INPUT_BYTES {
            return Err(Failure::new(
                "SIZE_LIMIT_EXCEEDED",
                "Image files are limited to 32 MiB.",
            ));
        }
        let original = tools::load_image_bytes(bytes)?;
        let mut preview = image_preview(&original)?;
        preview["fileName"] = json!(name);
        IMAGE.with_borrow_mut(|image| {
            *image = Some(OpenImage {
                name: name.to_owned(),
                original,
                edited: None,
            })
        });
        Ok(preview)
    })();
    response(result)
}

#[wasm_bindgen]
pub fn execute(operation: &str, payload: &str) -> String {
    let result = if payload.len() > 8 * MAX_INPUT_BYTES {
        Err(Failure::new(
            "SIZE_LIMIT_EXCEEDED",
            "Operation input is too large.",
        ))
    } else {
        serde_json::from_str(payload)
            .map_err(|_| Failure::new("INVALID_INPUT", "Invalid operation input."))
            .and_then(|payload| dispatch(operation, &payload))
    };

    response(result)
}

fn response(result: Result<Value, Failure>) -> String {
    match result {
        Ok(value) => json!({"result": value}).to_string(),
        Err(error) => json!({"error": {"code": error.code, "message": error.message}}).to_string(),
    }
}

fn dispatch(operation: &str, payload: &Value) -> Result<Value, Failure> {
    let cancelled = AtomicBool::new(false);
    let field = |key: &str| {
        let value = payload[key]
            .as_str()
            .ok_or_else(|| Failure::new("INVALID_INPUT", format!("{key} must be a string.")))?;
        if value.len() > MAX_INPUT_BYTES {
            return Err(Failure::new(
                "SIZE_LIMIT_EXCEEDED",
                "Input is larger than 1 MiB.",
            ));
        }
        Ok(value)
    };
    match operation {
        "formatJson" => {
            let text = format_json(field("text")?, field("indentation")?)?;
            Ok(json!({"text": text}))
        }
        "convertData" => {
            for key in ["input", "format", "indentation"] {
                field(key)?;
            }
            tools::convert_data(payload)
        }
        "convertTimestamp" => timestamp_result(field("value")?, field("source")?),
        "compareText" => {
            let left = field("left")?;
            let right = field("right")?;
            if [left, right]
                .iter()
                .any(|text| split_diff_lines(text).len() > 2000)
            {
                return Err(Failure::new(
                    "SIZE_LIMIT_EXCEEDED",
                    "Diff is limited to 2,000 lines per side.",
                ));
            }
            compare_text(left, right, &cancelled)
        }
        "evaluateRegex" => {
            for key in ["pattern", "text", "replacement"] {
                field(key)?;
            }
            tools::evaluate_regex(payload, &cancelled)
        }
        "renderMarkdown" => tools::render_markdown(field("markdown")?),
        "commandData" => {
            field("category")?;
            if field("action")? != "list" {
                field("value")?;
            }
            tools::command_data(payload)
        }
        "generateQr" | "saveQrImage" => {
            field("type")?;
            if !payload["parameters"].is_object() {
                return Err(Failure::new(
                    "INVALID_INPUT",
                    "QR code fields must be an object.",
                ));
            }
            let (result, png) = tools::generate_qr(payload)?;
            if operation == "saveQrImage" {
                return Ok(json!({"png": STANDARD.encode(png)}));
            }
            Ok(result)
        }
        "imageEdit" | "imageReset" | "imageSave" | "imageSplit" => IMAGE.with_borrow_mut(|image| {
            let image = image.as_mut().ok_or_else(|| {
                Failure::new(
                    "INVALID_INPUT",
                    "Open an image before using this operation.",
                )
            })?;
            let current = image.edited.as_ref().unwrap_or(&image.original);
            match operation {
                "imageEdit" => {
                    field("action")?;
                    let edited = tools::edit_image(current, payload, &cancelled)?;
                    let preview = image_preview(&edited)?;
                    image.edited = Some(edited);
                    Ok(preview)
                }
                "imageReset" => {
                    let preview = image_preview(&image.original)?;
                    image.edited = None;
                    Ok(preview)
                }
                "imageSplit" => {
                    let mut files = serde_json::Map::new();
                    let mut bytes = 0;
                    tools::for_each_image_tile(current, payload, &cancelled, |x, y, tile| {
                        let png = tools::encode_png(&tile)?;
                        bytes += png.len();
                        if bytes > 32 * MAX_INPUT_BYTES {
                            return Err(Failure::new("SIZE_LIMIT_EXCEEDED", "Split images are limited to 32 MiB."));
                        }
                        files.insert(format!("tile_{x}_{y}.png"), json!(STANDARD.encode(png)));
                        Ok(())
                    })?;
                    Ok(json!({"files": files, "fileName": format!("{}-tiles.zip", image_stem(&image.name))}))
                }
                _ => {
                    let (extension, content_type) = match payload["format"].as_str().unwrap_or("png") {
                        "png" => ("png", "image/png"),
                        "jpeg" => ("jpg", "image/jpeg"),
                        "webp" => ("webp", "image/webp"),
                        "gif" => ("gif", "image/gif"),
                        "bmp" => ("bmp", "image/bmp"),
                        _ => return Err(Failure::new("INVALID_INPUT", "Unsupported image format.")),
                    };
                    let stem = image_stem(&image.name);
                    let file_name = format!("{stem}-edited.{extension}");
                    let path = std::path::Path::new(&file_name);
                    let bytes = if extension == "jpg" {
                        tools::save_image_bytes(&DynamicImage::ImageRgb8(current.to_rgb8()), path)?
                    } else {
                        tools::save_image_bytes(current, path)?
                    };
                    Ok(json!({
                        "encoded": STANDARD.encode(bytes),
                        "fileName": file_name,
                        "contentType": content_type,
                    }))
                }
            }
        }),
        _ => Err(Failure::new(
            "UNSUPPORTED_OPERATION",
            "This operation is unavailable in the browser.",
        )),
    }
}

fn image_preview(image: &DynamicImage) -> Result<Value, Failure> {
    Ok(json!({
        "imageDataUrl": tools::image_preview_data_url(image)?,
        "width": image.width(),
        "height": image.height(),
    }))
}

fn image_stem(file_name: &str) -> &str {
    std::path::Path::new(file_name)
        .file_stem()
        .and_then(|name| name.to_str())
        .unwrap_or("image")
}
