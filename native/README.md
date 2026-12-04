# macOS snapshot helper

`Native.swift` is a windowless JSON-lines daemon for macOS 14 or later. It uses AppKit, ScreenCaptureKit, and ApplicationServices. It does not run OCR, read accessibility text, or write screenshots to disk. Stdout is reserved for protocol JSON.

## Build

Stop the running helper before replacing the executable, then build from the package root:

```sh
xcrun swiftc -swift-version 5 -O -parse-as-library -target "$(uname -m)-apple-macosx14.0" \
  -framework AppKit -framework ScreenCaptureKit -framework ApplicationServices \
  native/Native.swift -o native/AppSnapshot
codesign -s - --identifier local.dsh.app-snapshot native/AppSnapshot
```

Type-check without touching a running executable:

```sh
xcrun swiftc -swift-version 5 -parse-as-library -typecheck \
  -target "$(uname -m)-apple-macosx14.0" \
  -framework AppKit -framework ScreenCaptureKit -framework ApplicationServices \
  native/Native.swift
```

The checked-in binary is arm64. Keep the installed path stable: rebuilding or re-signing can change the helper's TCC identity and require granting Screen Recording again.

## Protocol

Each stdin line is a JSON object with `id` and `action`. Each command produces one response carrying the same id:

```json
{"id":"example","ok":true,"value":{}}
{"id":"example","ok":false,"error":{"code":"SCREEN_PERMISSION_REQUIRED","message":"..."}}
```

Actions:

| Action | Purpose |
| --- | --- |
| `status` | Permissions, settings, ready state. |
| `configure` | Update shortcut, sound, captureMode, reduceMotion. |
| `capture` | Capture frontmost external window; optional `mode: "front" \| "picker" \| "hover"`. |
| `capture-window` | Capture a specific `windowId` returned by `windows`. |
| `windows` | List up to 16 shareable windows with 420 px JPEG thumbnails. |
| `request-screen` | Prompt for Screen Recording permission. |
| `request-accessibility` | Prompt for Accessibility permission. |
| `quit` | Stop monitors and exit. |

Settings:

```json
{"shortcut":"double-command","sound":true,"captureMode":"front","reduceMotion":false,"includeText":false,"ocr":false}
```

`shortcut` is `double-command`, `cmd-shift-s`, or `off`. `captureMode` is `front`, `picker`, or `hover`. `includeText` and `ocr` are accepted for compatibility but always forced false.

Startup emits `{"event":"ready","value":status}`. Shortcut captures emit `{"event":"capture","value":snapshot}` or `{"event":"error","value":{"code":"...","message":"..."}}`. A shortcut in picker mode activates DSH and emits `{"event":"picker"}` instead of capturing.

## Capture behavior

- **front**: uses the frontmost regular application; if DSH or the helper is frontmost, scans front-to-back for the first layer-0 window owned by another application.
- **picker**: the host UI requests `windows`, the user picks one, then `capture-window` runs.
- **hover**: reads the pointer location and immediately captures the first layer-0 window containing it. No selection overlay is shown. If the pointer is over DSH itself, returns `NO_WINDOW_UNDER_POINTER`.

Images come from `SCScreenshotManager` without the cursor, long side capped at 2400 px, PNG. Window-list thumbnails are JPEG at 420 px.

## Feedback

After a successful capture the helper shows a nonactivating, mouse-ignoring panel at screen-saver level, excluded from window sharing. The captured window frame shrinks to a centered rounded thumbnail over 260 ms, holds 200 ms, then fades over 100 ms. A bottom pill shows the app icon, app name, and window title. With Reduce Motion or `reduceMotion: true`, the thumbnail only fades over 90 ms. The panel never becomes key or main and does not switch applications.

When `sound` is true, the helper plays the macOS screenshot shutter from `/System/Library/Components/CoreAudio.component/Contents/SharedSupport/SystemSounds/system/` (`Grab.aif`, falling back to `Screen Capture.aif`). Missing assets or playback failure keep the capture successful but silent.

## Privacy and limits

- Only explicit capture actions create images; there is no polling, continuous capture, or background recording.
- `request-screen` and `request-accessibility` are user-initiated UI actions. Accessibility is used for global shortcut monitoring, not for reading UI content.
- Captures are window-only. DRM or macOS-protected content may be blank or excluded.
- No OCR, no accessibility text, no image files on disk. Images live in memory and are returned as base64.
- Visible sensitive content remains in the pixels. Redaction is a client-side annotation step, not automatic.
- Screenshot content is never logged. Callers must avoid logging base64 payloads.
