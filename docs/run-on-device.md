# Run on a physical phone (USB + live development)

This guide targets **Windows + Android over USB**, which matches day-to-day development for this repo. **iOS** requires a Mac and Xcode; see [iOS (Mac only)](#ios-mac-only) at the end.

---

## Part 1 — One-time setup (laptop)

### Install toolchain

Follow React Native: [Set up your environment (Android)](https://reactnative.dev/docs/set-up-your-environment?platform=android).

| Tool | Purpose |
|------|---------|
| **Node 22.11+** | Required by this monorepo |
| **JDK 17** | Android Gradle builds |
| **Android Studio** | SDK, platform tools |
| **Android SDK** | Platform + **SDK Platform-Tools** |

In Android Studio: **Settings → Languages & Frameworks → Android SDK** — install the platform version(s) React Native 0.86 expects (install what the wizard suggests).

### Environment variables (Windows)

Example paths (adjust if your SDK lives elsewhere):

- `ANDROID_HOME` = `C:\Users\<you>\AppData\Local\Android\Sdk`
- Add to **Path**:
  - `%ANDROID_HOME%\platform-tools`
  - `%ANDROID_HOME%\emulator` (optional)

Restart the terminal (and Cursor) after changing env vars.

### Install dependencies

From the repo root:

```powershell
cd C:\Users\murar\OneDrive\Desktop\voice-remainder-app
npm install
```

---

## Part 2 — One-time setup (phone)

1. **Developer mode** — **Settings → About phone** → tap **Build number** ~7 times.
2. **USB debugging** — **Settings → Developer options → USB debugging** → On.
3. Connect the phone with a **data-capable** USB cable.
4. On the phone, **Allow USB debugging** when prompted (optionally “Always allow”).

Verify:

```powershell
adb devices
```

Expected:

```text
List of devices attached
XXXXXXXX    device
```

| `adb devices` shows | Action |
|---------------------|--------|
| `unauthorized` | Unplug, accept RSA prompt on phone, retry |
| Empty list | OEM USB driver, another cable/port, confirm debugging is on |

---

## Part 3 — First run (two terminals)

Metro serves JavaScript. Gradle builds the native app and installs it on the device.

### Terminal 1 — Metro (keep running)

```powershell
cd C:\Users\murar\OneDrive\Desktop\voice-remainder-app
npm run mobile:start
```

Clear Metro cache (after dependency fixes): `npm run mobile:start:reset` — do **not** use `npm run mobile:start -- --reset-cache` (npm workspaces eat that flag).

Wait until the dev server is ready.

### Forward Metro over USB

The app loads the bundle from your laptop on port **8081**. With USB, map it:

```powershell
adb reverse tcp:8081 tcp:8081
```

Re-run this after unplugging the phone or if you see “Could not connect to development server”.

### Terminal 2 — Install and launch

```powershell
cd C:\Users\murar\OneDrive\Desktop\voice-remainder-app
npm run mobile:android
```

The first Gradle build can take several minutes. When it finishes, **Voice Reminder** should open on the phone.

---

## Part 4 — Live development (Fast Refresh)

With Metro running and the app open:

| You change | Result |
|------------|--------|
| `.tsx` / `.ts` / styles in `apps/mobile` or `packages/backend` | **Fast Refresh** — UI updates in seconds |
| Save in the editor | Metro rebundles; the phone updates |

### If the UI did not update

1. Confirm Metro (Terminal 1) has no errors.
2. `adb reverse tcp:8081 tcp:8081`
3. Open the **dev menu** — shake the device, or:

   ```powershell
   adb shell input keyevent 82
   ```

4. Ensure **Fast Refresh** is on; tap **Reload**.

### When you must rebuild (`npm run mobile:android` again)

- Changes under `apps/mobile/android/`
- New or updated **native** npm dependencies (`npm install` + native modules)
- Some changes to `AndroidManifest.xml`, Gradle, or app icons

Pure JS/TS in `apps/mobile/src` and `packages/backend` usually only need Metro + Fast Refresh.

---

## Part 5 — Daily workflow

```powershell
# Terminal 1
cd C:\Users\murar\OneDrive\Desktop\voice-remainder-app
npm run mobile:start
```

```powershell
# Terminal 2 (phone connected)
adb reverse tcp:8081 tcp:8081
# First launch of the day or after native changes:
npm run mobile:android
```

After the app is installed once, you can often leave Metro running and reopen the app on the phone. If the red “development server” screen appears, run `adb reverse` again and **Reload**.

---

## Part 6 — Optional: Wi‑Fi bundler (no `adb reverse`)

Phone and laptop on the **same Wi‑Fi**; Windows firewall must allow inbound **8081**:

1. `ipconfig` → note **IPv4** (e.g. `192.168.1.5`).
2. Dev menu → set the bundler host to `192.168.1.5:8081`.

USB + `adb reverse` is usually simpler on Windows.

---

## Troubleshooting

| Problem | Try |
|---------|-----|
| Red screen / unable to load script | Metro running, `adb reverse tcp:8081 tcp:8081`, Reload |
| `adb devices` empty | Debugging on, cable, driver, port |
| Gradle: `@react-native/gradle-plugin` does not exist | Run `npm install` from **repo root**; `settings.gradle` uses root `node_modules` (monorepo). **File → Sync Project with Gradle Files** |
| SDK not found | `ANDROID_HOME`, SDK installed in Android Studio |
| Edits in `@voice-reminder/backend` missing | Save file; Reload; Metro watches the monorepo (`apps/mobile/metro.config.js`) |
| Multiple devices | Unplug extras or set `ANDROID_SERIAL` |

---

## iOS (Mac only)

Windows cannot build or sign iOS apps. On a Mac:

1. Install Xcode and CocoaPods per [React Native iOS setup](https://reactnative.dev/docs/set-up-your-environment?platform=ios).
2. From repo root: `npm install`, then `npm run mobile:start` and `npm run mobile:ios`.
3. Connect the iPhone via USB, trust the computer, select the device in Xcode if needed.
4. Fast Refresh works the same way with Metro running.

---

## Related

- [README.md](../README.md) — install and scripts
- [layers.md](./layers.md) — project structure