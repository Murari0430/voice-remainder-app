# Architecture

For a full walkthrough (boot order, layer mapping, and how to add new screens), see **[layers.md](./layers.md)**.

To run on a USB-connected phone with live reload, see **[run-on-device.md](./run-on-device.md)**.

## Monorepo

```
voice-remainder-app/
├── apps/mobile/          # React Native (Metro 0.86)
└── packages/backend/       # Domain layer (reminders API)
```

## Local backend on device

Unlike **ratham-employee-app**, which calls a remote HTTP API, this app wires `packages/backend` into the mobile binary:

1. **UI** (`apps/mobile/src/screens`) calls `getLocalBackend()`.
2. **`ReminderService`** (`packages/backend`) validates input and delegates to storage.
3. **`sqliteReminderStorage`** persists rows in on-device SQLite via `@op-engineering/op-sqlite`.

No network round-trips are required for CRUD. Voice files (future) can live under app sandbox storage with URIs stored in SQLite.

## Mobile stack (aligned with ratham-employee-app)

| Piece | Choice |
|-------|--------|
| React Native | 0.86.2 |
| Bundler | Metro (`react-native start`) |
| Navigation | React Navigation 7 (stack) |
| Animations | Reanimated 4.6 + worklets (babel plugin) |
| Gestures | react-native-gesture-handler |

Redux, Firebase, and remote config are intentionally omitted until product features need them.