# WhatsApp Notes App — Phase 1

## What's implemented
- WhatsApp .txt export parser (Android + iOS formats, media/deleted/system detection)
- Day/session-gap segmentation into notes (3hr gap, min 3 messages)
- SQLite storage with FTS5 full-text search (Hindi + English, unicode61 tokenizer)
- Android share-intent: share a WhatsApp export directly into this app
- Manual note creation (typing)
- Note list, search, and detail screens

## Not yet built (later phases)
- Voice input for new notes
- iOS build/testing (needs Apple Developer Program enrollment — separate step)
- Cross-device sync

## Running this on your phone

One-time setup:
```
npm install
npm install -g eas-cli
eas login
eas build --platform android --profile development
```
Scan the QR code EAS gives you, install the resulting APK on your phone.

Daily development loop after that:
```
npx expo start --dev-client
```
Scan the QR shown in the terminal with the dev build app already on your phone.

## Testing the import
**Use "Without Media" when exporting from WhatsApp for Phase 1.** This matters more
than it sounds: "With Media" exports as a `.zip` (mime type `application/zip`), and
our Android share-intent filter is currently set to `text/*` — so a `.zip` export
won't even make this app appear in WhatsApp's share sheet. "Without Media" exports
as a plain `.txt` (`text/plain`), which matches the filter and shares directly.

Handling `.zip` imports (unzip, then parse) is a reasonable Phase 1.5 addition if
you want media captions searchable too — the parser already handles `(file attached)`
captions correctly (see the real-data test from your uploaded chat), the missing
piece is just the unzip step before parsing.

From WhatsApp: open a chat → ⋮ → More → Export chat → **Without Media** →
share the resulting `.txt` to this app via the Android share sheet.

## Known unknowns worth testing on-device
- FTS5 prefix-query behavior (`word*`) with mixed Devanagari/Latin queries — validated
  in Node during Phase 0, not yet confirmed inside the actual SQLite build Expo ships.
- Whether `expo-share-intent`'s file path resolves cleanly to a readable UTF-8 string
  via `expo-file-system` across both a fresh install and after an app restart.
