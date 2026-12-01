# Tauri Native Bridge

The React UI uses a typed operation contract to call the Rust host. The
[Tauri transport](../../frontend/src/platform/tauri/bridge.ts) invokes
`start_operation` and `cancel_operation` and listens for `native-bridge`
events. The [TypeScript contract](../../frontend/src/shared/bridge/types.ts)
defines each operation's input and output.

## Format JSON

For `formatJson`, the transport sends the following request as
`invoke("start_operation", { request })`. The request ID identifies this call
when subsequent events arrive.

```json
{
  "contractVersion": "2",
  "requestId": "format-json-1",
  "operation": "formatJson",
  "payload": {
    "text": "{\"name\":\"DevTools\"}",
    "indentation": "2"
  }
}
```

Rust validates the request and emits a `started` event when it accepts the
operation. It emits the formatted text in a separate `completed` event:

```json
{
  "type": "completed",
  "requestId": "format-json-1",
  "result": {
    "text": "{\n  \"name\": \"DevTools\"\n}"
  }
}
```

The [operation client](../../frontend/src/shared/bridge/operation-client.ts)
matches the event to the request ID and validates the result against the
operation's expected output before resolving it.

## Progress, errors, and cancellation

| Event | Meaning |
| --- | --- |
| `started` | Rust accepted the request. |
| `progress` | Operations that report progress send a percentage and a message. |
| `completed` | The operation finished and returned its result. |
| `failed` | The operation failed and returned an error code and message. The transport also reports a rejected start as a failure. |
| `cancelled` | The operation acknowledged cancellation. A cancellation request may race with completion. |

The transport requests cancellation with
`invoke("cancel_operation", { requestId })`. Consult the [architecture
guide](architecture.md) for the frontend and Rust responsibilities and
[Adding a Tool](adding-new-tools.md) for the implementation checklist.
