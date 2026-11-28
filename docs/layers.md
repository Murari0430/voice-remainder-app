# Layered architecture (backend mental model → this app)

This project is a **monorepo**:

| Package | Role |
|---------|------|
| `apps/mobile` | React Native UI + native SQLite adapter |
| `packages/backend` | Domain logic and storage **contracts** (no HTTP server) |

Compared to **ratham-employee-app** (remote API):

| Ratham | voice-remainder-app |
|--------|---------------------|
| Screen → Redux/actions → axios → server | Screen → `getLocalBackend()` → `ReminderService` → SQLite |

There is no network controller. Screens (or future hooks) call the same **service** class on the device.

---

## Layer mapping

| Classic backend | This project |
|-----------------|--------------|
| HTTP **controller** | **`src/screens/*`** — user actions call async functions |
| **Service** | **`packages/backend/src/reminderService.ts`** |
| **Repository / DAO** | **`apps/mobile/src/backend/sqliteReminderStorage.ts`** |
| **Entities / DTOs** | **`packages/backend/src/types.ts`** |
| **Utils** | Screen helpers (e.g. `formatWhen`), **`inMemoryStorage`** in tests |
| **Composition / DI** | **`apps/mobile/src/backend/localBackend.ts`** |
| **Response** | Promises + React state (not JSON over HTTP) |

```mermaid
flowchart LR
  subgraph mobile["apps/mobile"]
    index["index.js"]
    App["App.tsx"]
    Routes["Routes.tsx"]
    Screen["screens/Home"]
    Local["localBackend.ts"]
    SQLite["sqliteReminderStorage.ts"]
  end
  subgraph pkg["packages/backend"]
    Svc["ReminderService"]
    Types["types + ReminderStorage"]
  end
  index --> App --> Routes --> Screen
  Screen --> Local --> Svc --> Types
  Svc --> SQLite
```

---

## Boot sequence (where the frontend starts)

### 1. `apps/mobile/index.js` — entry

Native loads the JS bundle from Metro. This file:

- Imports `react-native-gesture-handler` first.
- Registers the root with `AppRegistry.registerComponent`.

Analogous to a server **`main`**.

### 2. `apps/mobile/App.tsx` — app shell

Global providers only (not a feature screen):

- `GestureHandlerRootView`
- `SafeAreaProvider`
- `NavigationContainer`
- `Routes`

Like a root **layout** in a web app.

### 3. `src/navigation/Routes.tsx` — router

Stack navigator: route name → screen component. Initial route is `HOME`.

- `src/constants/navigationStrings.ts` — route name constants.

### 4. `src/screens/Home/Home.tsx` — screen (view + orchestration)

Today this screen combines:

- **View** — list, loading, errors, buttons.
- **Orchestration** — `refresh`, `seedDemo` → `getLocalBackend()` → service.

As the app grows, split into **`useReminders` hooks** and optional Redux (ratham-style).

---

## Local “backend” packages

### `localBackend.ts` — facade / composition root

`getLocalBackend()`:

- Wires `new ReminderService(createSqliteReminderStorage())`.
- Single init via singleton + `initPromise`.

UI code should use this instead of constructing services directly.

### `ReminderService` (`packages/backend`)

Business rules:

- Validates title and `scheduledAt`.
- CRUD via injected `ReminderStorage`.

No React, SQL, or SQLite imports.

### `ReminderStorage` (`packages/backend/src/storage/types.ts`)

Interface for persistence. Tests use `inMemoryStorage`; the app uses SQLite.

### `sqliteReminderStorage.ts` (`apps/mobile`)

Implements `ReminderStorage` with `@op-engineering/op-sqlite` and `voice_reminder.db`.

Lives under **mobile** because it depends on a native module.

---

## Example flow: “Add sample reminder”

1. `Home.tsx` — `seedDemo()` on button press.
2. `getLocalBackend()` — `localBackend.ts`.
3. `createReminder(...)` — `ReminderService` validates input.
4. `storage.createReminder` — SQL `INSERT` in `sqliteReminderStorage.ts`.
5. `refresh()` → `listReminders()` → `setReminders` → list re-renders.

---

## Supporting files

| Path | Purpose |
|------|---------|
| Root `package.json` | npm workspaces, `mobile:start` scripts |
| `apps/mobile/metro.config.js` | Bundles JS; watches monorepo for `@voice-reminder/backend` |
| `apps/mobile/babel.config.js` | TS/JSX + Reanimated worklets |
| `apps/mobile/app.json` | Native bundle id / display name |
| `android/` / `ios/` | Native hosts for React Native |
| `packages/backend/__tests__` | Service tests without a device |

---

## Adding a new feature screen (template)

When you add e.g. **Create Reminder**, keep the same direction of dependencies:

```
screens/CreateReminder/CreateReminder.tsx   ← UI + calls facade
        ↓
backend/localBackend.ts                   ← getLocalBackend()
        ↓
packages/backend/reminderService.ts       ← rules only
        ↓
backend/sqliteReminderStorage.ts          ← SQL (or future adapters)
```

**Checklist**

1. Add route name in `navigationStrings.ts`.
2. Register screen in `Routes.tsx`.
3. Implement screen; use `getLocalBackend()` for all data changes.
4. If new rules apply (e.g. max duration), extend **`ReminderService`** in `packages/backend`.
5. If new fields need persistence, update **`types.ts`**, service, SQLite schema in **`sqliteReminderStorage.ts`**, and tests in **`packages/backend/__tests__`**.

Do **not** import `@op-engineering/op-sqlite` from screens or from `packages/backend`.

---

## Growth path (ratham alignment)

| Layer | Now | Next |
|-------|-----|------|
| Entry | `index.js` → `App.tsx` | Same |
| Routing | Single stack / Home | Auth stack, tabs, deep links |
| State | `useState` in screens | Redux Toolkit + persist (optional) |
| Data access | `getLocalBackend()` | Same facade; optional `store/apiActions` |
| Domain | `ReminderService` | Voice paths, notifications, more services in `packages/backend` |

See also [architecture.md](./architecture.md) for stack versions and local-storage overview.