use serde::Serialize;
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};

mod tools;

pub use tools::{
    command_data, convert_data, edit_image, evaluate_regex, generate_qr, image_preview_data_url,
    load_image, render_markdown, save_image_bytes, split_image,
};

pub const MAX_OUTPUT_BYTES: usize = 4 * 1024 * 1024;

#[derive(Debug)]
pub struct Failure {
    pub code: &'static str,
    pub message: String,
}

impl Failure {
    pub fn new(code: &'static str, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }
}

pub fn format_json(text: &str, indentation: &str) -> Result<String, Failure> {
    let value: Value = serde_json::from_str(text)
        .map_err(|error| Failure::new("INVALID_INPUT", error.to_string()))?;
    let output = if indentation == "minified" {
        serde_json::to_string(&value)
            .map_err(|error| Failure::new("INTERNAL_ERROR", error.to_string()))?
    } else {
        let indent = match indentation {
            "2" => b"  ".as_slice(),
            "4" => b"    ".as_slice(),
            "tab" => b"\t".as_slice(),
            _ => {
                return Err(Failure::new(
                    "INVALID_INPUT",
                    "Unsupported JSON indentation.",
                ))
            }
        };
        let mut bytes = Vec::new();
        let formatter = serde_json::ser::PrettyFormatter::with_indent(indent);
        let mut serializer = serde_json::Serializer::with_formatter(&mut bytes, formatter);
        value
            .serialize(&mut serializer)
            .map_err(|error| Failure::new("INTERNAL_ERROR", error.to_string()))?;
        bytes.push(b'\n');
        String::from_utf8(bytes)
            .map_err(|error| Failure::new("INTERNAL_ERROR", error.to_string()))?
    };
    if output.len() > MAX_OUTPUT_BYTES {
        return Err(Failure::new(
            "SIZE_LIMIT_EXCEEDED",
            "Formatted output is larger than 4 MiB.",
        ));
    }
    Ok(output)
}

pub fn timestamp_result(value: &str, source: &str) -> Result<Value, Failure> {
    use chrono::{DateTime, Local, NaiveDate, NaiveDateTime, SecondsFormat, Utc};

    let invalid = || Failure::new("INVALID_INPUT", "Enter a valid timestamp or ISO-8601 date.");
    let instant = match source {
        "seconds" => {
            let seconds = value.trim().parse::<i64>().map_err(|_| invalid())?;
            DateTime::<Utc>::from_timestamp(seconds, 0).ok_or_else(invalid)?
        }
        "milliseconds" => {
            let milliseconds = value.trim().parse::<i64>().map_err(|_| invalid())?;
            DateTime::<Utc>::from_timestamp_millis(milliseconds).ok_or_else(invalid)?
        }
        "iso" => {
            if let Ok(date) = DateTime::parse_from_rfc3339(value.trim()) {
                date.with_timezone(&Utc)
            } else {
                let text = value.trim();
                let local = [
                    NaiveDateTime::parse_from_str(text, "%Y-%m-%dT%H:%M:%S%.f"),
                    NaiveDateTime::parse_from_str(text, "%Y-%m-%d %H:%M:%S%.f"),
                ]
                .into_iter()
                .find_map(Result::ok)
                .or_else(|| {
                    NaiveDate::parse_from_str(text, "%Y-%m-%d")
                        .ok()?
                        .and_hms_opt(0, 0, 0)
                })
                .ok_or_else(invalid)?;
                local_datetime_to_utc(&local).ok_or_else(invalid)?
            }
        }
        _ => return Err(invalid()),
    };
    let seconds = (instant.timestamp_millis() / 1000).to_string();
    let milliseconds = instant.timestamp_millis().to_string();
    Ok(json!({
        "seconds": seconds,
        "milliseconds": milliseconds,
        "utc": instant.to_rfc3339_opts(SecondsFormat::Millis, true),
        "local": instant.with_timezone(&Local).to_rfc3339_opts(SecondsFormat::Millis, false),
    }))
}

fn local_datetime_to_utc(local: &chrono::NaiveDateTime) -> Option<chrono::DateTime<chrono::Utc>> {
    use chrono::{Duration, Local, LocalResult, Offset, TimeZone};

    match Local.from_local_datetime(local) {
        LocalResult::Single(date) => Some(date.with_timezone(&chrono::Utc)),
        LocalResult::Ambiguous(first, second) => {
            Some(first.min(second).with_timezone(&chrono::Utc))
        }
        LocalResult::None => {
            for minutes in 1..=24 * 60 {
                let before_time = local.checked_sub_signed(Duration::minutes(minutes))?;
                let after_time = local.checked_add_signed(Duration::minutes(minutes))?;
                let (LocalResult::Single(before), LocalResult::Single(after)) = (
                    Local.from_local_datetime(&before_time),
                    Local.from_local_datetime(&after_time),
                ) else {
                    continue;
                };
                let gap_seconds = after.offset().fix().local_minus_utc()
                    - before.offset().fix().local_minus_utc();
                if gap_seconds > 0 {
                    let adjusted =
                        local.checked_add_signed(Duration::seconds(i64::from(gap_seconds)))?;
                    return match Local.from_local_datetime(&adjusted) {
                        LocalResult::Single(date) => Some(date.with_timezone(&chrono::Utc)),
                        LocalResult::Ambiguous(first, second) => {
                            Some(first.min(second).with_timezone(&chrono::Utc))
                        }
                        LocalResult::None => None,
                    };
                }
            }
            None
        }
    }
}

pub fn split_diff_lines(text: &str) -> Vec<String> {
    let normalized = text.replace("\r\n", "\n").replace('\r', "\n");
    if normalized.is_empty() {
        return Vec::new();
    }
    let mut lines = normalized
        .split('\n')
        .map(str::to_owned)
        .collect::<Vec<_>>();
    if lines.last().is_some_and(String::is_empty) {
        lines.pop();
    }
    lines
}

pub fn compare_text(left: &str, right: &str, cancelled: &AtomicBool) -> Result<Value, Failure> {
    let left = split_diff_lines(left);
    let right = split_diff_lines(right);
    let columns = right.len() + 1;
    let mut lcs = vec![0u16; (left.len() + 1) * columns];
    for i in (0..left.len()).rev() {
        if cancelled.load(Ordering::Relaxed) {
            return Err(Failure::new("CANCELLED", "Operation was cancelled."));
        }
        for j in (0..right.len()).rev() {
            let index = i * columns + j;
            lcs[index] = if left[i] == right[j] {
                lcs[(i + 1) * columns + j + 1] + 1
            } else {
                lcs[(i + 1) * columns + j].max(lcs[i * columns + j + 1])
            };
        }
    }
    let mut changes = Vec::new();
    let (mut i, mut j) = (0, 0);
    while i < left.len() && j < right.len() {
        if cancelled.load(Ordering::Relaxed) {
            return Err(Failure::new("CANCELLED", "Operation was cancelled."));
        }
        if left[i] == right[j] {
            changes.push((0, left[i].clone(), right[j].clone()));
            i += 1;
            j += 1;
        } else if lcs[(i + 1) * columns + j] >= lcs[i * columns + j + 1] {
            changes.push((1, left[i].clone(), String::new()));
            i += 1;
        } else {
            changes.push((2, String::new(), right[j].clone()));
            j += 1;
        }
    }
    while i < left.len() {
        changes.push((1, left[i].clone(), String::new()));
        i += 1;
    }
    while j < right.len() {
        changes.push((2, String::new(), right[j].clone()));
        j += 1;
    }
    let mut rows = Vec::new();
    let mut index = 0;
    while index < changes.len() {
        match changes[index].0 {
            0 => {
                rows.push(json!({"left":changes[index].1, "right":changes[index].2, "leftChanged":false, "rightChanged":false}));
                index += 1;
            }
            1 if changes.get(index + 1).is_some_and(|change| change.0 == 2) => {
                rows.push(json!({"left":changes[index].1, "right":changes[index + 1].2, "leftChanged":true, "rightChanged":true}));
                index += 2;
            }
            1 => {
                rows.push(json!({"left":changes[index].1, "right":"", "leftChanged":true, "rightChanged":false}));
                index += 1;
            }
            _ => {
                rows.push(json!({"left":"", "right":changes[index].2, "leftChanged":false, "rightChanged":true}));
                index += 1;
            }
        }
    }
    Ok(json!({"rows":rows}))
}

pub async fn send_http_request(
    payload: &Value,
    cancelled: &AtomicBool,
    mut progress: impl FnMut(i32, &str),
) -> Result<Value, Failure> {
    use futures_util::StreamExt;
    use reqwest::header::{HeaderName, HeaderValue, CONTENT_TYPE};
    use std::sync::{Arc, OnceLock};
    use std::time::{Duration, Instant};

    let invalid = || {
        Failure::new(
            "INVALID_INPUT",
            "Enter a valid HTTP or HTTPS URL and method.",
        )
    };
    let object = payload.as_object().expect("validated request object");
    let method = object["method"].as_str().expect("validated method");
    let original_url = object["url"].as_str().expect("validated URL");
    let parameters = object["parameters"]
        .as_array()
        .expect("validated parameters");
    let url_text = if parameters.is_empty() {
        original_url.to_owned()
    } else {
        let base_url = original_url.split('?').next().unwrap_or_default();
        let query = parameters
            .iter()
            .filter_map(|parameter| {
                let parameter = parameter.as_object().expect("validated parameter");
                let key = parameter["key"].as_str().expect("validated key");
                if key.is_empty() {
                    return None;
                }
                let value = parameter["value"].as_str().expect("validated value");
                Some(format!(
                    "{}={}",
                    percent_encode_query_component(key),
                    percent_encode_query_component(value)
                ))
            })
            .collect::<Vec<_>>()
            .join("&");
        if query.is_empty() {
            base_url.to_owned()
        } else {
            format!("{base_url}?{query}")
        }
    };
    let url = reqwest::Url::parse(&url_text).map_err(|_| invalid())?;
    if !matches!(url.scheme(), "http" | "https") || url.host_str().is_none() {
        return Err(invalid());
    }
    let mut headers = reqwest::header::HeaderMap::new();
    headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
    for (name, value) in object["headers"].as_object().expect("validated headers") {
        let name = HeaderName::from_bytes(name.trim().as_bytes()).map_err(|_| invalid())?;
        let value = HeaderValue::from_str(value.as_str().expect("validated header value"))
            .map_err(|_| {
                Failure::new(
                    "INVALID_INPUT",
                    "A request header is invalid or restricted.",
                )
            })?;
        headers.insert(name, value);
    }

    let blocked_redirect_url = Arc::new(OnceLock::new());
    let redirect_url = Arc::clone(&blocked_redirect_url);
    let default_redirect = reqwest::redirect::Policy::default();
    let client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::custom(move |attempt| {
            if attempt
                .previous()
                .first()
                .is_some_and(|original| original.origin() == attempt.url().origin())
            {
                default_redirect.redirect(attempt)
            } else {
                let _ = redirect_url.set(attempt.url().clone());
                attempt.stop()
            }
        }))
        .connect_timeout(Duration::from_secs(30))
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|_| Failure::new("INTERNAL_ERROR", "Could not initialize the HTTP client."))?;
    let method = reqwest::Method::from_bytes(method.as_bytes()).map_err(|_| invalid())?;
    let mut request = client.request(method, url).headers(headers);
    let username = object["username"].as_str().expect("validated username");
    let password = object["password"].as_str().expect("validated password");
    if !username.is_empty() && !password.is_empty() {
        request = request.basic_auth(username, Some(password));
    }
    if matches!(object["method"].as_str(), Some("POST" | "PUT")) {
        request = request.body(object["body"].as_str().expect("validated body").to_owned());
    }
    if cancelled.load(Ordering::Relaxed) {
        return Err(Failure::new("CANCELLED", "Operation was cancelled."));
    }

    progress(5, "Sending HTTP request");
    let started = Instant::now();
    let response = tokio::select! {
        response = request.send() => response,
        _ = wait_for_cancellation(cancelled) => return Err(Failure::new("CANCELLED", "Operation was cancelled.")),
    };
    let response = match response {
        Ok(response) => response,
        Err(error) => {
            let (error_code, message) = if error.is_timeout() {
                (4, "Operation timed out.")
            } else if error.is_connect() {
                (3, "Could not connect to the server.")
            } else {
                (99, "Network request failed.")
            };
            return Ok(json!({
                "status": 0,
                "reason": "",
                "elapsedMs": started.elapsed().as_millis() as u64,
                "errorCode": error_code,
                "error": message,
                "body": "",
                "bytes": 0,
            }));
        }
    };
    if response
        .content_length()
        .is_some_and(|length| length > MAX_OUTPUT_BYTES as u64)
    {
        return Err(Failure::new(
            "SIZE_LIMIT_EXCEEDED",
            "HTTP response body is limited to 4 MiB.",
        ));
    }
    let status = response.status();
    let reason = status.canonical_reason().unwrap_or("");
    let mut stream = response.bytes_stream();
    let mut body = Vec::new();
    let mut read_error = false;
    loop {
        let chunk = tokio::select! {
            chunk = stream.next() => chunk,
            _ = wait_for_cancellation(cancelled) => return Err(Failure::new("CANCELLED", "Operation was cancelled.")),
        };
        match chunk {
            Some(Ok(chunk)) => {
                if body.len() + chunk.len() > MAX_OUTPUT_BYTES {
                    return Err(Failure::new(
                        "SIZE_LIMIT_EXCEEDED",
                        "HTTP response body is limited to 4 MiB.",
                    ));
                }
                body.extend_from_slice(&chunk);
            }
            Some(Err(_)) => {
                read_error = true;
                break;
            }
            None => break,
        }
    }
    progress(95, "Preparing HTTP response");
    let error_code = if read_error {
        99
    } else {
        http_status_error_code(status.as_u16())
    };
    let error = if read_error {
        "Could not read the response body."
    } else if error_code == 0 {
        ""
    } else {
        reason
    };
    let mut result = json!({
        "status": status.as_u16(),
        "reason": reason,
        "elapsedMs": started.elapsed().as_millis() as u64,
        "errorCode": error_code,
        "error": error,
        "body": String::from_utf8_lossy(&body),
        "bytes": body.len(),
    });
    if let Some(url) = blocked_redirect_url.get() {
        result["blockedRedirectUrl"] = json!(url.as_str());
    }
    Ok(result)
}

fn percent_encode_query_component(value: &str) -> String {
    const HEX: &[u8; 16] = b"0123456789ABCDEF";
    let mut encoded = String::with_capacity(value.len());
    for byte in value.bytes() {
        if byte.is_ascii_alphanumeric() || b"-._~".contains(&byte) {
            encoded.push(byte as char);
        } else {
            encoded.push('%');
            encoded.push(HEX[(byte >> 4) as usize] as char);
            encoded.push(HEX[(byte & 0x0f) as usize] as char);
        }
    }
    encoded
}

pub async fn wait_for_cancellation(cancelled: &AtomicBool) {
    while !cancelled.load(Ordering::Relaxed) {
        tokio::time::sleep(std::time::Duration::from_millis(50)).await;
    }
}

fn http_status_error_code(status: u16) -> i32 {
    match status {
        100..=399 => 0,
        401 => 204,
        403 => 201,
        404 => 203,
        400..=499 => 299,
        _ => 399,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde::Deserialize;
    use std::sync::Arc;

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct FormatFixture {
        input: FormatInput,
        expected: String,
    }

    #[derive(Deserialize)]
    struct FormatInput {
        text: String,
        indentation: String,
    }

    #[test]
    fn format_json_matches_shared_qt_contract_fixtures() {
        let fixtures: Vec<FormatFixture> = serde_json::from_str(include_str!(
            "../../../tests/fixtures/tauri-format-json.json"
        ))
        .expect("shared format JSON fixtures are valid");
        assert!(!fixtures.is_empty());
        for fixture in fixtures {
            assert_eq!(
                format_json(&fixture.input.text, &fixture.input.indentation).unwrap(),
                fixture.expected
            );
        }
    }

    #[derive(Deserialize)]
    struct DiffFixture {
        input: DiffInput,
        expected: Value,
    }

    #[derive(Deserialize)]
    struct DiffInput {
        left: String,
        right: String,
    }

    #[test]
    fn compare_text_matches_shared_qt_contract_fixtures() {
        let fixtures: Vec<DiffFixture> = serde_json::from_str(include_str!(
            "../../../tests/fixtures/tauri-compare-text.json"
        ))
        .expect("shared compare text fixtures are valid");
        assert!(!fixtures.is_empty());
        let cancelled = AtomicBool::new(false);
        for fixture in fixtures {
            assert_eq!(
                compare_text(&fixture.input.left, &fixture.input.right, &cancelled).unwrap(),
                fixture.expected
            );
        }
    }

    #[test]
    fn convert_timestamp_preserves_negative_milliseconds_and_timezone() {
        let negative = timestamp_result("-1", "milliseconds").unwrap();
        assert_eq!(negative["seconds"], "0");
        assert_eq!(negative["milliseconds"], "-1");
        assert_eq!(negative["utc"], "1969-12-31T23:59:59.999Z");

        let offset = timestamp_result("2026-01-02T03:04:05.006+09:00", "iso").unwrap();
        assert_eq!(offset["utc"], "2026-01-01T18:04:05.006Z");
        assert_eq!(offset["milliseconds"], "1767290645006");
    }

    #[test]
    fn convert_timestamp_matches_shared_qt_fixture() {
        let cases: Vec<Value> =
            serde_json::from_str(include_str!("../../../tests/fixtures/tauri-timestamp.json"))
                .unwrap();
        for case in cases {
            if case.get("timeZone").is_some()
                && std::env::var("TZ").ok().as_deref() != case["timeZone"].as_str()
            {
                continue;
            }
            match case.get("errorCode") {
                Some(code) => assert_eq!(
                    timestamp_result(
                        case["input"]["value"].as_str().unwrap(),
                        case["input"]["source"].as_str().unwrap()
                    )
                    .unwrap_err()
                    .code,
                    code.as_str().unwrap(),
                    "{}",
                    case["name"]
                ),
                None => {
                    let result = timestamp_result(
                        case["input"]["value"].as_str().unwrap(),
                        case["input"]["source"].as_str().unwrap(),
                    )
                    .unwrap();
                    for key in ["seconds", "milliseconds", "utc"] {
                        assert_eq!(
                            result[key], case["expected"][key],
                            "{}: {key}",
                            case["name"]
                        );
                    }
                    assert!(chrono::DateTime::parse_from_rfc3339(
                        result["local"].as_str().unwrap()
                    )
                    .is_ok());
                }
            }
        }
    }

    fn local_http_payload(url: String) -> Value {
        json!({
            "method":"GET",
            "url":url,
            "headers":{},
            "username":"",
            "password":"",
            "body":"",
            "parameters":[{"key":"q","value":"hello world","description":""}]
        })
    }

    #[tokio::test]
    async fn sends_http_requests_with_query_parameters_to_a_real_local_server() {
        use std::io::{BufRead, BufReader, Write};
        use std::net::TcpListener;
        use std::thread;

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let server = thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut request_line = String::new();
            reader.read_line(&mut request_line).unwrap();
            assert!(request_line.contains("/path?q=hello%20world"));
            let mut line = String::new();
            loop {
                line.clear();
                reader.read_line(&mut line).unwrap();
                if line == "\r\n" || line.is_empty() {
                    break;
                }
            }
            let body = "response";
            write!(
                stream,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                body.len(),
                body
            )
            .unwrap();
        });
        let payload = local_http_payload(format!("http://{address}/path?existing=1"));
        let cancelled = AtomicBool::new(false);
        let result = send_http_request(&payload, &cancelled, |_, _| {})
            .await
            .unwrap();
        assert_eq!(result["status"], 200);
        assert!(result.get("blockedRedirectUrl").is_none());
        assert_eq!(result["body"], "response");
        assert_eq!(result["bytes"], 8);
        assert_eq!(result["errorCode"], 0);
        server.join().unwrap();
    }

    #[tokio::test]
    async fn follows_same_origin_redirects_and_returns_cross_origin_redirects() {
        use std::io::{BufRead, BufReader, Write};
        use std::net::TcpListener;
        use std::thread;

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let server = thread::spawn(move || {
            for (expected, response) in [
                ("/start", "302 Found\r\nLocation: /next"),
                (
                    "/next",
                    "307 Temporary Redirect\r\nLocation: https://example.invalid/",
                ),
            ] {
                let (mut stream, _) = listener.accept().unwrap();
                let mut reader = BufReader::new(&stream);
                let mut line = String::new();
                reader.read_line(&mut line).unwrap();
                assert!(line.starts_with(&format!("GET {expected}")));
                loop {
                    line.clear();
                    if reader.read_line(&mut line).unwrap() == 0 || line == "\r\n" {
                        break;
                    }
                }
                write!(
                    stream,
                    "HTTP/1.1 {response}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                )
                .unwrap();
            }
        });

        let result = send_http_request(
            &local_http_payload(format!("http://{address}/start")),
            &AtomicBool::new(false),
            |_, _| {},
        )
        .await
        .unwrap();
        assert_eq!(result["status"], 307);
        assert_eq!(result["blockedRedirectUrl"], "https://example.invalid/");
        assert_eq!(result["errorCode"], 0);
        server.join().unwrap();
    }

    #[tokio::test]
    async fn cancellation_aborts_an_active_http_request() {
        use std::io::{BufRead, BufReader, Write};
        use std::net::TcpListener;
        use std::thread;
        use std::time::Duration;

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let server = thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut line = String::new();
            loop {
                line.clear();
                reader.read_line(&mut line).unwrap();
                if line == "\r\n" || line.is_empty() {
                    break;
                }
            }
            thread::sleep(Duration::from_millis(250));
            let _ = write!(stream, "HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n");
        });
        let cancelled = Arc::new(AtomicBool::new(false));
        let cancel_after_start = cancelled.clone();
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_millis(20)).await;
            cancel_after_start.store(true, Ordering::Relaxed);
        });
        let result = send_http_request(
            &local_http_payload(format!("http://{address}/slow")),
            &cancelled,
            |_, _| {},
        )
        .await
        .unwrap_err();
        assert_eq!(result.code, "CANCELLED");
        server.join().unwrap();
    }

    #[test]
    fn maps_http_status_errors_to_qt_bridge_codes() {
        assert_eq!(http_status_error_code(401), 204);
        assert_eq!(http_status_error_code(403), 201);
        assert_eq!(http_status_error_code(404), 203);
        assert_eq!(http_status_error_code(500), 399);
    }
}
