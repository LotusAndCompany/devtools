use crate::Failure;
use base64::{
    alphabet,
    engine::{general_purpose, DecodePaddingMode, GeneralPurpose},
    Engine,
};
use serde::Serialize;
use serde_json::{ser::PrettyFormatter, Serializer, Value};
use std::io::{self, Write};

const JWT_BASE64: GeneralPurpose = GeneralPurpose::new(
    &alphabet::URL_SAFE,
    general_purpose::NO_PAD.with_decode_padding_mode(DecodePaddingMode::Indifferent),
);
const MAX_PART_BYTES: usize = 1024 * 1024;

#[derive(Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
enum Part {
    Decoded { json: String },
    InvalidBase64,
    InvalidJson,
    TooLarge,
}

#[derive(Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
enum Token<'a> {
    Empty,
    InvalidStructure,
    Decoded {
        header: Part,
        payload: Part,
        signature: &'a str,
    },
}

/// Inspect the two JSON segments. The signature is returned as input text.
pub fn decode_jwt(input: &str) -> Result<Value, Failure> {
    let input = input.trim();
    let mut segments = input.split('.');
    let token = match (
        segments.next(),
        segments.next(),
        segments.next(),
        segments.next(),
    ) {
        _ if input.is_empty() => Token::Empty,
        (Some(header), Some(payload), signature, None)
            if !header.is_empty() && !payload.is_empty() =>
        {
            Token::Decoded {
                header: decode_part(header)?,
                payload: decode_part(payload)?,
                signature: signature.unwrap_or_default(),
            }
        }
        _ => Token::InvalidStructure,
    };
    serde_json::to_value(token)
        .map_err(|_| Failure::new("INTERNAL_ERROR", "Could not return the decoded JWT."))
}

fn decode_part(segment: &str) -> Result<Part, Failure> {
    let Ok(bytes) = JWT_BASE64.decode(segment) else {
        return Ok(Part::InvalidBase64);
    };
    let Ok(value @ (Value::Object(_) | Value::Array(_))) = serde_json::from_slice(&bytes) else {
        return Ok(Part::InvalidJson);
    };

    let mut output = PartWriter::default();
    let mut serializer =
        Serializer::with_formatter(&mut output, PrettyFormatter::with_indent(b"    "));
    match value.serialize(&mut serializer) {
        Ok(()) => String::from_utf8(output.0)
            .map(|json| Part::Decoded { json })
            .map_err(|_| Failure::new("INTERNAL_ERROR", "Could not format the decoded JWT.")),
        Err(error) if error.io_error_kind() == Some(io::ErrorKind::FileTooLarge) => {
            Ok(Part::TooLarge)
        }
        Err(_) => Err(Failure::new(
            "INTERNAL_ERROR",
            "Could not format the decoded JWT.",
        )),
    }
}

#[derive(Default)]
struct PartWriter(Vec<u8>);

impl Write for PartWriter {
    fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
        if bytes.len() > MAX_PART_BYTES - self.0.len() {
            return Err(io::ErrorKind::FileTooLarge.into());
        }
        self.0.extend_from_slice(bytes);
        Ok(bytes.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn decodes_padded_and_unpadded_parts_and_leaves_signature_intact() {
        let result = decode_jwt(" \neyJhIjoxfQ==.eyJiIjoyfQ.<raw  signature> \t").unwrap();
        assert_eq!(
            result,
            json!({
                "status": "decoded",
                "header": {"status": "decoded", "json": "{\n    \"a\": 1\n}"},
                "payload": {"status": "decoded", "json": "{\n    \"b\": 2\n}"},
                "signature": "<raw  signature>"
            })
        );
        for token in ["e30.e30", "e30.e30."] {
            assert_eq!(decode_jwt(token).unwrap()["signature"], "");
        }
    }

    #[test]
    fn distinguishes_empty_input_from_invalid_segments() {
        assert_eq!(decode_jwt(" \n ").unwrap(), json!({"status":"empty"}));
        for token in ["broken", ".e30", "e30.", "e30.e30.sig.extra", "a.b.c.d.e"] {
            assert_eq!(
                decode_jwt(token).unwrap(),
                json!({"status":"invalidStructure"}),
                "{token}"
            );
        }
    }

    #[test]
    fn distinguishes_part_errors_and_preserves_the_other_part() {
        let result = decode_jwt("!!!.W10.???").unwrap();
        assert_eq!(result["header"]["status"], "invalidBase64");
        assert_eq!(result["payload"]["json"], "[]");
        assert_eq!(result["signature"], "???");

        for bad_payload in ["bm90LWpzb24", "dHJ1ZQ"] {
            let result = decode_jwt(&format!("e30.{bad_payload}.sig")).unwrap();
            assert_eq!(result["header"]["json"], "{}");
            assert_eq!(result["payload"]["status"], "invalidJson");
        }
    }

    #[test]
    fn preserves_large_numbers_and_limits_expanded_output() {
        let payload = JWT_BASE64.encode(br#"{"sub":90071992547409931234}"#);
        let result = decode_jwt(&format!("e30.{payload}")).unwrap();
        assert!(result["payload"]["json"]
            .as_str()
            .unwrap()
            .contains("90071992547409931234"));

        let expanded = format!("[{}0]", "0,".repeat(MAX_PART_BYTES / 6));
        let result = decode_jwt(&format!("e30.{}", JWT_BASE64.encode(expanded))).unwrap();
        assert_eq!(result["header"]["json"], "{}");
        assert_eq!(result["payload"]["status"], "tooLarge");
    }
}
