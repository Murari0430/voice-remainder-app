# Voice Reminder (monorepo)

React Native mobile app with an **on-device backend** — modeled after [ratham-employee-app](https://github.com/) Metro / RN 0.86 tooling, but with persistence bundled in-repo instead of a remote API.

## Layout

| Path | Role |
|------|------|
| `apps/mobile` | React Native 0.86 app (Metro bundler, Android / iOS native projects) |
| `packages/backend` | Shared domain logic (`ReminderService`) and storage interfaces — runs on the phone via SQLite |

Data is stored locally in SQLite (`voice_reminder.db`) through `@op-engineering/op-sqlite`. No external server is required for normal operation.

## Prerequisites

- Node **22.11+** (same as ratham-employee-app)
- React Native environment: [Set up your environment](https://reactnative.dev/docs/set-up-your-environment)

## Install

From the repo root:

```bash
npm install
```

## Run Metro

```bash
npm run mobile:start
```

## Run on Android

In another terminal:

```bash
npm run mobile:android
```

## Scripts

- `npm run mobile:start` — Metro bundler
- `npm run mobile:android` / `mobile:ios` — native run
- `npm run backend:test` — unit tests for `@voice-reminder/backend`
- `npm run typecheck` — TypeScript check for the mobile app

## Architecture docs

- [docs/architecture.md](./docs/architecture.md) — stack, monorepo, local SQLite
- [docs/layers.md](./docs/layers.md) — layer-by-layer guide (controller → service → storage mental model)
- [docs/run-on-device.md](./docs/run-on-device.md) — USB Android device, Metro, Fast Refresh

## Comparison with ratham-employee-app

| | ratham-employee-app | this repo |
|--|---------------------|-----------|
| Bundler | Metro (`react-native start`) | Same |
| RN version | 0.86.2 | 0.86.2 |
| Navigation | React Navigation stack + tabs | Stack (home first) |
| Backend | Remote HTTP API | `packages/backend` + SQLite on device |
| State | Redux + persist | Local screens first (Redux can be added next) |

Next steps (planned): voice capture/playback, notifications, Redux if needed, and richer reminder CRUD UI.