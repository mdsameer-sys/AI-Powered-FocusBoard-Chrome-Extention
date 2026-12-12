# Focus Dashboard — Atomic Phased Task Breakdown (`tasks.md`)

**Source PRD:** [FocusBoard_PRD.md](file:///d:/AI_Pro_Imp_Notes/Project_Section_AIPRO/Focusboard_Extention/FocusBoard_PRD.md)  
**Target Platform:** Google Chrome (Desktop) — Manifest V3  
**Recommended Stack:** React, Vite, JavaScript/TypeScript, CSS/Tailwind CSS, `chrome.storage.local`, IndexedDB, `declarativeNetRequest`, Extension Service Worker  
**Execution Rule:** Complete, test, and verify each phase (and its acceptance gate) before starting the next phase. Within a phase, follow the `Depends on` links; tasks sharing the same satisfied dependencies may be executed in parallel.

---

## Phase Dependency Map

```mermaid
flowchart TD
    P1["Phase 1: Project Setup & Dashboard Foundation"]
    P2["Phase 2: Profile & Original-Quality Wallpaper"]
    P3["Phase 3: Daily Focus & Task Manager"]
    P4["Phase 4: Focus Mode, Activation Animation & Blocklist"]
    P5["Phase 5: Motivational Blocked Page"]
    P6["Phase 6: Settings Integration & UI/A11y Polish"]
    P7["Phase 7: End-to-End QA, Security Audit & Release"]

    P1 --> P2
    P1 --> P3
    P2 --> P4
    P3 --> P4
    P4 --> P5
    P2 --> P6
    P3 --> P6
    P5 --> P6
    P6 --> P7
```

> [!IMPORTANT]
> **PRD Execution Order:** Although Phase 2 and Phase 3 only depend technically on Phase 1, follow the PRD's sequential phase-by-phase workflow (`Phase 1 -> Phase 2 -> Phase 3 -> Phase 4 -> Phase 5 -> Phase 6 -> Phase 7`) and pass each phase gate before advancing.

---

## Phase 1 — Project Setup and Dashboard Foundation

**Goal:** Produce a loadable Manifest V3 Chrome extension that replaces the New Tab page with a responsive dashboard displaying a default background, personalized greeting (`MD Sameer`), and live local clock/date.

### 1.1 Project Scaffolding & Manifest V3 Configuration

- [x] **P1-T01: Initialize Vite + React project structure**
  - **Depends on:** None
  - **Scope:** Initialize `package.json` with React, ReactDOM, Vite, and Chrome extension build configuration (`vite.config.js`). Create modular directories: `public/icons/`, `src/components/`, `src/pages/`, `src/services/`, `src/hooks/`, `src/styles/`.
  - **Files:** `package.json`, `vite.config.js`, directory skeleton
  - **Done when:** `npm run build` compiles a clean React bundle into `dist/` without errors.

- [x] **P1-T02: Add extension icons and static assets**
  - **Depends on:** `P1-T01`
  - **Scope:** Create/place extension icon PNGs (`16x16`, `48x48`, `128x128`) in `public/icons/` and configure build copying into `dist/`.
  - **Files:** `public/icons/icon-16.png`, `public/icons/icon-48.png`, `public/icons/icon-128.png`
  - **Done when:** Built `dist/` includes all icon sizes at valid paths.

- [x] **P1-T03: Create Manifest V3 configuration with New Tab override**
  - **Depends on:** `P1-T01`, `P1-T02`
  - **Scope:** Author `manifest.json` (`manifest_version: 3`, name, version, description, icons, `chrome_url_overrides.newtab` pointing to built `index.html`). Request only minimal Phase 1 permissions (add `storage` and `declarativeNetRequest` when needed or document least-privilege baseline).
  - **Files:** `manifest.json` (and copy rule in `vite.config.js` if not in `public/`)
  - **Done when:** Extension loads cleanly in `chrome://extensions` Developer Mode with zero manifest warnings.

### 1.2 Storage Defaults & Dashboard Shell

- [x] **P1-T04: Define default state schema and safe storage wrapper stub**
  - **Depends on:** `P1-T01`
  - **Scope:** Create `src/services/storage.js` defining canonical default schema from PRD Section 8.4 (`profile: { name: "MD Sameer" }`, `dailyFocus: { text: "", localDate: "" }`, `tasks: []`, `focusMode: { enabled: false }`, `blocklist: []`, `clockSettings: { format: "12-hour", showSeconds: false, showDate: true }`, `wallpaper: { assetId: null }`) plus a safe read/merge helper (using `chrome.storage.local` with local fallback for dev preview).
  - **Files:** `src/services/storage.js`
  - **Done when:** Initialized state always returns `"MD Sameer"` as default profile name and valid defaults without mutating missing keys.

- [x] **P1-T05: Create default full-screen wallpaper styling and responsive dashboard layout**
  - **Depends on:** `P1-T01`
  - **Scope:** Build `src/pages/Dashboard.jsx`, `src/App.jsx`, `src/main.jsx`, and base CSS (`src/styles/`) with a clean full-screen default backdrop, subtle text-readability treatment (contrast-safe typography), and responsive desktop layout containers for greeting, clock, focus area, tasks, Focus Mode control, and Settings trigger.
  - **Files:** `src/pages/Dashboard.jsx`, `src/App.jsx`, `src/main.jsx`, `src/styles/`
  - **Done when:** Dashboard renders full-viewport with readable typography across `1280x720`, `1440x900`, and `1920x1080` without horizontal overflow.

### 1.3 Greeting & Live Clock

- [x] **P1-T06: Implement time-of-day greeting helper and `Greeting` component**
  - **Depends on:** `P1-T04`, `P1-T05`
  - **Scope:** Create `src/components/Greeting.jsx` displaying `"<TimeGreeting>, <Name>"` using local time buckets:
    - `05:00–11:59`: `Good morning`
    - `12:00–16:59`: `Good afternoon`
    - `17:00–20:59`: `Good evening`
    - `21:00–04:59`: `Welcome back`
    Default name is `MD Sameer`. Update greeting automatically if time crosses a boundary while open.
  - **Files:** `src/components/Greeting.jsx`
  - **Done when:** Unit/manual checks verify all four time boundary transitions and default name `"MD Sameer"`.

- [x] **P1-T07: Implement `useClock` hook and `Clock` component**
  - **Depends on:** `P1-T04`, `P1-T05`
  - **Scope:** Create `src/hooks/useClock.js` and `src/components/Clock.jsx` to render current local time and date, supporting `12-hour` / `24-hour` format, optional seconds, and optional date visibility from `clockSettings`, updating live without page refresh and cleaning up intervals on unmount.
  - **Files:** `src/hooks/useClock.js`, `src/components/Clock.jsx`
  - **Done when:** Clock ticks accurately without refresh, respects `clockSettings`, and leaks no timers.

### 1.4 Phase 1 Gate & Documentation

- [x] **P1-T08: Initialize `README.md` and run Phase 1 verification**
  - **Depends on:** `P1-T03`, `P1-T06`, `P1-T07`
  - **Scope:** Document project setup, build steps, and Chrome Developer Mode loading instructions in `README.md`. Load unpacked `dist/` in Chrome, open a New Tab, verify greeting (`MD Sameer`), live clock, default background, responsive desktop sizes, and zero console errors.
  - **Files:** `README.md`
  - **Done when:** Phase 1 acceptance criteria pass 100%.

---

## Phase 2 — Profile and Original-Quality Wallpaper

**Goal:** Add a Settings entry point to edit the user's display name with immediate greeting updates, and implement full-quality wallpaper upload, preview, replacement, persistence, and reset-to-default using IndexedDB without any compression or resizing.

### 2.1 Storage Permissions & Settings Entry Point

- [x] **P2-T01: Add `storage` permission to `manifest.json` and finalize `chrome.storage.local` CRUD helpers**
  - **Depends on:** `P1-T03`, `P1-T04`
  - **Scope:** Add `"storage"` permission to `manifest.json`. Implement atomic get/set/partial-update helpers in `src/services/storage.js` with error handling so failures never corrupt existing keys.
  - **Files:** `manifest.json`, `src/services/storage.js`
  - **Done when:** Data written via `storage.js` persists across extension reloads and browser restarts; storage errors surface cleanly without data loss.

- [x] **P2-T02: Build Settings trigger button and `SettingsModal` shell**
  - **Depends on:** `P1-T05`, `P2-T01`
  - **Scope:** Add an accessible Settings icon button on `Dashboard.jsx` and create `src/components/SettingsModal.jsx` (open/close state, Escape key to close, backdrop click close, accessible `aria-label` and dialog semantics).
  - **Files:** `src/pages/Dashboard.jsx`, `src/components/SettingsModal.jsx`
  - **Done when:** Clicking Settings opens the modal cleanly; Escape or close button dismisses it cleanly.

### 2.2 Profile Display Name Editing

- [x] **P2-T03: Implement display name editor inside Settings**
  - **Depends on:** `P1-T06`, `P2-T01`, `P2-T02`
  - **Scope:** Add Profile section in `SettingsModal.jsx` with input prefilled from `profile.name`, validation (reject empty/whitespace-only or explain validation), Save action persisting to `chrome.storage.local`, and immediate propagation to `Dashboard.jsx` / `Greeting.jsx`.
  - **Files:** `src/components/SettingsModal.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** Saving a new name immediately updates the dashboard greeting and persists across new tabs and browser restarts.

### 2.3 Original-Quality Wallpaper Pipeline (IndexedDB)

- [x] **P2-T04: Build `wallpaper.js` IndexedDB store preserving exact file bytes**
  - **Depends on:** `P2-T01`
  - **Scope:** Create `src/services/wallpaper.js` backed by IndexedDB (`saveWallpaper(file)`, `getWallpaper(assetId)`, `deleteWallpaper(assetId)`). Store the raw `File`/`Blob` directly **without** drawing to `<canvas>`, resizing, downscaling, or recompressing. Store only `{ assetId }` (and optional non-destructive metadata like `fileName`, `mimeType`, `byteSize`) in `chrome.storage.local`.
  - **Files:** `src/services/wallpaper.js`, `src/services/storage.js`
  - **Done when:** Stored blob retrieved from IndexedDB is byte-for-byte identical (`blob.size === file.size`, `blob.type === file.type`) and retains original `naturalWidth` × `naturalHeight`.

- [x] **P2-T05: Implement wallpaper file validation and quota/storage error handling**
  - **Depends on:** `P2-T04`
  - **Scope:** Validate MIME types/extensions strictly for JPG/JPEG (`image/jpeg`), PNG (`image/png`), and WebP (`image/webp`). Define and communicate an explicit max file-size limit (e.g., documented threshold) and catch `QuotaExceededError` or unreadable/corrupt image decoding (`img.onerror`) with clear user-facing errors. Never silently compress or degrade quality to fit limits.
  - **Files:** `src/services/wallpaper.js`
  - **Done when:** Unsupported types, oversized files, corrupt images, and storage failures display clear errors and leave any active wallpaper intact.

- [x] **P2-T06: Build `WallpaperSettings` component (upload, preview, apply/replace, reset)**
  - **Depends on:** `P2-T02`, `P2-T04`, `P2-T05`
  - **Scope:** Create `src/components/WallpaperSettings.jsx` allowing users to:
    1. Select an image file from disk.
    2. Preview the selected image before applying (revoking preview Object URLs cleanly).
    3. Apply or replace the active wallpaper (cleaning up the previous IndexedDB blob after new blob commits safely).
    4. Reset to the default wallpaper (clearing `wallpaper.assetId` and removing the stored blob).
    Ensure **no** auto-rotation, slideshow, brightness, crop, position, or overlay controls are added.
  - **Files:** `src/components/WallpaperSettings.jsx`, `src/components/SettingsModal.jsx`
  - **Done when:** Users can upload, preview without applying, apply/replace, and reset to default; previous blobs are cleaned up safely.

- [x] **P2-T07: Render persisted full-screen wallpaper on `Dashboard.jsx`**
  - **Depends on:** `P1-T05`, `P2-T04`, `P2-T06`
  - **Scope:** On dashboard mount and on wallpaper state change, load `wallpaper.assetId` from IndexedDB, generate an Object URL (`URL.createObjectURL`), render full-screen with CSS `object-fit: cover` / `background-size: cover` (visual viewport fit only; stored file untouched), revoke old Object URLs on change/unmount, and fall back gracefully to the default background if the blob is missing or unreadable.
  - **Files:** `src/pages/Dashboard.jsx`
  - **Done when:** Uploaded wallpaper appears full-screen immediately after applying, survives tab opens and Chrome restarts, and gracefully recovers if IndexedDB data is missing.

### 2.4 Phase 2 Gate Verification

- [x] **P2-T08: Verify Phase 2 acceptance criteria & update `README.md`**
  - **Depends on:** `P2-T03`, `P2-T07`
  - **Scope:** Verify: (a) display name updates greeting immediately and persists; (b) JPG/PNG/WebP upload, preview, replace, and reset work; (c) stored blob byte size and `naturalWidth`/`naturalHeight` exactly match the uploaded source image; (d) oversized/invalid files show clear errors without degradation; (e) no out-of-scope wallpaper controls exist; (f) `README.md` reflects Phase 2.
  - **Files:** `README.md`
  - **Done when:** All Phase 2 acceptance criteria pass with zero console errors.

---

## Phase 3 — Daily Focus and Task Manager

**Goal:** Implement the local-calendar-day main focus prompt/display/edit flow and a persistent lightweight task list.

### 3.1 Daily Focus (Local Calendar Day Logic)

- [x] **P3-T01: Build local calendar date helper and `focus.js` service**
  - **Depends on:** `P2-T01`
  - **Scope:** Create `src/services/focus.js` with `getLocalDateString(date = new Date())` returning `"YYYY-MM-DD"` in the device's local timezone (never UTC-only `toISOString().slice(0,10)` and never a rolling 24-hour timer). Add helpers to check whether stored `dailyFocus.localDate` matches today's local date and to save/update `{ text, localDate }`.
  - **Files:** `src/services/focus.js`
  - **Done when:** Date formatting matches local calendar date across positive/negative UTC offsets and near midnight.

- [x] **P3-T02: Build `DailyFocus` component (prompt, display, inline edit)**
  - **Depends on:** `P1-T05`, `P3-T01`
  - **Scope:** Create `src/components/DailyFocus.jsx`:
    - When `dailyFocus.text` is empty or `dailyFocus.localDate !== today`, show **"What is your main focus today?"** with a text input, Enter-to-save support, and **Save Focus** action (reject empty/whitespace-only focus).
    - When saved for today, display the text prominently under **Today's Main Focus**.
    - Provide an **Edit** action to update today's focus without changing local date rules.
  - **Files:** `src/components/DailyFocus.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** Focus creates, displays, edits, and persists across tab openings and Chrome restarts on the same local date.

- [x] **P3-T03: Handle live local date rollover while dashboard remains open**
  - **Depends on:** `P3-T01`, `P3-T02`
  - **Scope:** Add a lightweight date-check mechanism (e.g., periodic check / minute boundary / `visibilitychange` / window `focus` check) in `DailyFocus.jsx` or `Dashboard.jsx` so if the local calendar date changes while the tab is open, the UI resets to the **"What is your main focus today?"** prompt immediately. Also subscribe to `chrome.storage.onChanged` so multiple open New Tab pages stay in sync.
  - **Files:** `src/components/DailyFocus.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** Simulating a date change while the dashboard is open resets the prompt; updating focus in one tab reflects in other open tabs.

### 3.2 Task Management

- [x] **P3-T04: Implement `useTasks` hook with persistent CRUD operations**
  - **Depends on:** `P2-T01`
  - **Scope:** Create `src/hooks/useTasks.js` managing `tasks` in `chrome.storage.local` (and syncing via `chrome.storage.onChanged`). Each task contains `{ id, title, completed, createdAt }`. Implement:
    - `addTask(title)`: trim input, reject empty/whitespace-only titles, generate unique `id` (`crypto.randomUUID()`), set `completed: false`, `createdAt: Date.now()`.
    - `toggleTask(id)`: flip `completed` between `true` and `false`.
    - `deleteTask(id)`: remove task by `id`.
    Ensure unfinished tasks are **never** cleared at midnight.
  - **Files:** `src/hooks/useTasks.js`
  - **Done when:** Task CRUD persists reliably across browser restarts and multi-tab sessions; midnight rollover leaves all tasks intact.

- [x] **P3-T05: Build `TaskList` component with empty state and keyboard submit**
  - **Depends on:** `P1-T05`, `P3-T04`
  - **Scope:** Create `src/components/TaskList.jsx` with:
    - Input supporting `Enter` key submit + Add button + validation feedback on empty submit.
    - Task items showing accessible checkbox/toggle (checkmark + strikethrough styling when completed) and accessible Delete button.
    - Clean empty state message when `tasks.length === 0`.
  - **Files:** `src/components/TaskList.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** Users can add, complete, reopen (uncomplete), and delete tasks, see the empty state when empty, and cannot submit blank tasks.

### 3.3 Phase 3 Gate Verification

- [x] **P3-T06: Verify Phase 3 acceptance criteria & update `README.md`**
  - **Depends on:** `P3-T03`, `P3-T05`
  - **Scope:** Test daily focus persistence across tabs/restarts, same-day editing, local date rollover reset, task creation/toggling/deletion, empty title rejection, persistence across restarts, and verify tasks survive midnight rollover. Update `README.md`.
  - **Files:** `README.md`
  - **Done when:** All Phase 3 acceptance criteria pass with zero console errors.

---

## Phase 4 — Focus Mode, Activation Animation, and Blocklist

**Goal:** Implement the Focus Mode toggle with a high-energy 60 FPS activation animation (respecting reduced motion), a validated/normalized blocklist with default suggestions, and independent `declarativeNetRequest` dynamic blocking managed by the MV3 background service worker.

### 4.1 Manifest V3 Service Worker & Permissions

- [x] **P4-T01: Verify MV3 `declarativeNetRequest` permissions and configure background service worker**
  - **Depends on:** `P2-T01`
  - **Scope:** Verify exact Chrome MV3 permissions required for dynamic blocking rules (`declarativeNetRequest` + `storage`; verify if `declarativeNetRequestWithHostAccess` / `host_permissions` is required for `redirect` vs `block` actions in MV3 and document why). Update `manifest.json` with `"background": { "service_worker": "background.js", "type": "module" }` (or Vite-bundled worker entry) and minimal required permissions.
  - **Files:** `manifest.json`, `vite.config.js`, `background.js`
  - **Done when:** Extension loads cleanly with minimal documented permissions and an active MV3 service worker in `chrome://extensions`.

### 4.2 Domain Validation, Normalization & Suggestions

- [x] **P4-T02: Implement domain validation, normalization, and duplicate detection in `blocking.js`**
  - **Depends on:** `P1-T01`
  - **Scope:** Create `src/services/blocking.js` with `normalizeDomainInput(rawInput)`:
    - Trim whitespace and lowercase.
    - Support bare domains (`instagram.com`, `www.youtube.com`) and full URLs (`https://www.reddit.com/r/example`).
    - Reject unsupported protocols (e.g., `chrome://`, `file://`, `javascript:`, `ftp://`), IP/empty/malformed hostnames, and invalid characters; return clear validation error messages.
    - Strip leading `www.` or normalize consistently? *(Ensure `instagram.com` matches `www.instagram.com` and `help.instagram.com`, and if user enters `www.youtube.com` or `youtube.com`, normalize predictably and prevent duplicates after normalization.)*
    - Export `DEFAULT_SUGGESTIONS` matching PRD Section 5.2:
      `instagram.com`, `youtube.com`, `linkedin.com`, `reddit.com`, `facebook.com`, `x.com`, `pinterest.com`, `netflix.com`, `twitch.tv`, `snapchat.com`.
  - **Files:** `src/services/blocking.js`
  - **Done when:** All valid/invalid/duplicate test cases pass (`notinstagram.com` is never treated as matching `instagram.com`).

- [x] **P4-T03: Build `BlocklistManager` UI component**
  - **Depends on:** `P2-T02`, `P4-T02`
  - **Scope:** Create `src/components/BlocklistManager.jsx` supporting:
    - Adding custom domains/URLs with inline validation messages.
    - Editing existing domain entries (re-validating and checking duplicates).
    - Enabling/disabling individual entries (`enabled: boolean`).
    - Removing entries.
    - Displaying `DEFAULT_SUGGESTIONS` with one-click individual add (showing already-added state) and **"Add All Suggestions"** action (deduplicating against existing entries).
    - Ensuring suggestions do **not** become active blocking rules until explicitly added/enabled and Focus Mode is ON.
  - **Files:** `src/components/BlocklistManager.jsx`, `src/services/storage.js`
  - **Done when:** Full blocklist CRUD + suggestions UX persists to `chrome.storage.local` and prevents duplicates/invalid entries.

### 4.3 Dynamic `declarativeNetRequest` Reconciliation (Service Worker)

- [x] **P4-T04: Implement deterministic `declarativeNetRequest` rule builder**
  - **Depends on:** `P4-T01`, `P4-T02`
  - **Scope:** Create pure helper(s) shared by `background.js` (e.g. `src/services/blocking.js`) that convert `{ focusMode, blocklist }` into Chrome `declarativeNetRequest` dynamic rules:
    - When `focusMode.enabled === false`: return `[]`.
    - When `focusMode.enabled === true`: for each entry with `enabled === true`, generate a deterministic rule with unique positive integer `id`, `priority: 1`, `condition` matching exact domain + all subdomains (`requestDomains: [entry.domain]` across `["main_frame", "sub_frame", "script", "xmlhttprequest", "media", "websocket", "other"]` — ensuring `instagram.com` matches `www.instagram.com` and `help.instagram.com`, NOT `notinstagram.com`, and blocking Service Worker–cached sites like YouTube), and Phase 4 blocking action (`type: "block"` initially, upgradeable to `redirect` in Phase 5).
    - Guard against Chrome's `MAX_NUMBER_OF_DYNAMIC_RULES` limit.
  - **Files:** `src/services/blocking.js`
  - **Done when:** Rule builder produces zero duplicate IDs, zero rules when OFF, and exact domain + subdomain rules when ON.

- [x] **P4-T05: Implement serialized rule reconciliation in `background.js`**
  - **Depends on:** `P4-T01`, `P4-T04`
  - **Scope:** In `background.js`, implement a serialized `reconcileBlockingRules()` function (queued/mutexed so concurrent storage events cannot race):
    - Read `{ focusMode, blocklist }` from `chrome.storage.local`.
    - On `chrome.runtime.onInstalled`: initialize missing storage keys with `focusMode: { enabled: false }` (guaranteed OFF on first install) and reconcile rules.
    - On `chrome.runtime.onStartup` and service worker top-level wakeup: reconcile rules.
    - On `chrome.storage.onChanged` (when `focusMode` or `blocklist` changes) and `FOCUSBOARD_RECONCILE_RULES` runtime messages from `App.jsx`: reconcile rules immediately and log errors cleanly.
    - Diff/replace via `chrome.declarativeNetRequest.getDynamicRules()` + `updateDynamicRules({ removeRuleIds, addRules })` so stale, duplicate, or conflicting rules are always cleared.
  - **Files:** `background.js`, `src/App.jsx`
  - **Done when:** Blocking activates/deactivates immediately via storage updates even with zero dashboard tabs open, and remains consistent across service worker and Chrome restarts.

### 4.4 Focus Mode Toggle & High-Energy Activation Animation

- [x] **P4-T06: Build `FocusToggle` component with clear active/inactive status**
  - **Depends on:** `P1-T05`, `P2-T01`, `P4-T05`
  - **Scope:** Create `src/components/FocusToggle.jsx` on the dashboard showing an accessible switch/button, clear inactive label when OFF, and a prominent **FOCUS MODE ACTIVE** indicator when ON. Toggling updates `focusMode.enabled` in `chrome.storage.local` immediately so `background.js` enforces rules without waiting on UI animation.
  - **Files:** `src/components/FocusToggle.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** Toggling ON/OFF updates storage and blocking immediately regardless of tab lifetime or animation state.

- [x] **P4-T07: Implement high-energy OFF->ON activation animation and smooth OFF transition**
  - **Depends on:** `P4-T06`
  - **Scope:** Design and implement GPU-composited CSS/motion effects (60 FPS target: e.g., coordinated radial pulse, light sweep, border/accent glow) on `Dashboard.jsx` / `FocusToggle.jsx`:
    - Trigger the high-energy animation **only** on an actual `OFF -> ON` toggle transition (track previous state via ref; **never** replay on initial mount, tab refresh, or new tab creation).
    - Trigger a smooth reverse transition on `ON -> OFF`.
    - Provide a clean `prefers-reduced-motion: reduce` alternative (instant/gentle opacity or border highlight, no sweeping motion).
    - Verify zero layout shift or interaction interference with clock, daily focus, tasks, or controls.
  - **Files:** `src/styles/` (animation keyframes), `src/components/FocusToggle.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** OFF->ON feels energetic and smooth at 60 FPS; refreshing or opening another New Tab shows `FOCUS MODE ACTIVE` without replaying the activation burst; reduced-motion works cleanly.

- [x] **P4-T07b: Add floating right-side Quick Links toggle and animated glass drawer**
  - **Depends on:** `P1-T05`, `P2-T01`, `P4-T07`
  - **Scope:** Add a floating right-edge `Links` toggle and `QuickLinksDrawer` pane matching the FocusBoard glass theme:
    - Opening plays a high-energy GPU-composited animation (edge pulse, aura flare, diagonal glass sweep, glowing border surge) with `prefers-reduced-motion` support; clicking `×` or pressing `Escape` closes smoothly and restores focus.
    - Validate and normalize `http(s)` URLs (`src/services/quickLinks.js`, rejecting `javascript:`/`data:`/`file:`), support optional custom labels with automatic hostname fallback, render local monogram badges (no external favicon requests), persist `quickLinks` in `chrome.storage.local`, and cover with unit tests (`tests/quickLinks.test.js`).
  - **Files:** `src/services/quickLinks.js`, `src/components/QuickLinksDrawer.jsx`, `src/services/storage.js`, `src/App.jsx`, `src/pages/Dashboard.jsx`, `src/styles/dashboard.css`, `tests/quickLinks.test.js`
  - **Done when:** Links persist across restarts, unsafe URLs are rejected, drawer opens with Focus-Mode-style animation, and `×` closes cleanly.

### 4.5 Phase 4 Gate Verification

- [x] **P4-T08: Verify Phase 4 acceptance criteria & update `README.md`**
  - **Depends on:** `P4-T03`, `P4-T05`, `P4-T07`, `P4-T07b`
  - **Scope:** Verify: OFF on first install; OFF allows all sites; ON blocks enabled domains + subdomains (`www.instagram.com`, `help.instagram.com`, `youtube.com`) and ignores `notinstagram.com`; adding/removing/toggling entries while ON updates rules live; closing all dashboard tabs still enforces blocking; restarting Chrome preserves state and rules; animation behavior and reduced-motion pass; Quick Links toggle/drawer opens, saves/opens/deletes links, and closes via `×`. Update `README.md`.
  - **Files:** `README.md`
  - **Done when:** All Phase 4 acceptance criteria pass.

---

## Phase 5 — Motivational Blocked Page

**Goal:** Replace raw browser blocking errors with a clean, full-screen extension-owned motivational blocked page showing the blocked domain, one of the two specified motivational quotes, and a loop-free Return to Focus Dashboard action.

### 5.1 MV3 Redirect/Interstitial Verification & Build Entry

- [x] **P5-T01: Verify MV3 `declarativeNetRequest` redirect to extension page and configure Vite multi-page entry**
  - **Depends on:** `P4-T04`, `P4-T05`
  - **Scope:** Confirm MV3 `declarativeNetRequest` `action: { type: "redirect", redirect: { extensionPath: "/blocked.html?domain=..." } }` behavior (note: verify `web_accessible_resources` entry in `manifest.json` if required by Chrome for redirects from external origins, and verify `host_permissions` if needed by MV3; document any Chrome MV3 constraint if encountered). Configure `vite.config.js` to build `blocked.html` alongside `index.html`.
  - **Files:** `manifest.json`, `vite.config.js`, `blocked.html`
  - **Done when:** Navigating to a blocked domain redirects cleanly to `chrome-extension://<id>/blocked.html?...` without Chrome blocking the extension resource or looping.

- [x] **P5-T02: Update `declarativeNetRequest` rules to redirect `main_frame` navigations to `blocked.html`**
  - **Depends on:** `P5-T01`
  - **Scope:** Update the rule builder in `src/services/blocking.js` / `background.js` so enabled blocklist rules target `resourceTypes: ["main_frame"]` and redirect to `/blocked.html?domain=<encoded-normalized-domain>` (passing only sanitized domain metadata). Ensure `chrome-extension://` URLs are never matched so redirect loops cannot occur.
  - **Files:** `src/services/blocking.js`, `background.js`
  - **Done when:** Visiting `https://instagram.com` or `https://www.instagram.com/reels` while Focus Mode is ON redirects directly to `blocked.html?domain=instagram.com` in a single hop.

### 5.2 Blocked Page UI & Safe Navigation

- [x] **P5-T03: Build `BlockedPage.jsx` with motivational quotes, domain display, and safe return action**
  - **Depends on:** `P5-T01`
  - **Scope:** Create `src/pages/BlockedPage.jsx` and its mount entry:
    - Safely parse and validate the `domain` query parameter as plain text (never render raw HTML or redirect to query-supplied URLs).
    - Select one of the two required motivational messages per display:
      1. `"There Is No Tomorrow."`
      2. `"Be disciplined: do what you hate to do, but do it like you love it."`
    - Display the blocked domain clearly (e.g., `instagram.com is blocked while Focus Mode is active`).
    - Provide a **"Return to Focus Dashboard"** button navigating safely to the extension dashboard (`index.html` or `chrome.tabs.update` / `window.location.href = chrome.runtime.getURL("index.html")` — avoiding external redirects or back-button loops into the blocked site).
    - Apply clean, full-screen motivational styling consistent with the dashboard.
  - **Files:** `src/pages/BlockedPage.jsx`, `src/blocked.jsx`, `src/styles/blocked.css`, `blocked.html`
  - **Done when:** Both motivational messages are supported, blocked domain renders safely, Return action opens the Focus Dashboard cleanly, and no redirect loop can occur.

### 5.3 Phase 5 Gate Verification

- [x] **P5-T04: Verify Phase 5 acceptance criteria & update `README.md`**
  - **Depends on:** `P5-T02`, `P5-T03`
  - **Scope:** Test blocked navigation on main domains and subdomains, verify both motivational messages appear across displays, verify malformed/missing `?domain=` fallback safety, verify Return to Focus Dashboard button, and confirm zero redirect loops. Update `README.md`.
  - **Files:** `README.md`
  - **Done when:** All Phase 5 acceptance criteria pass.

---

## Phase 6 — Settings Integration and Polish

**Goal:** Unify Profile, Wallpaper, Focus Mode & Blocklist, Clock preferences (P1), and confirmed destructive Reset controls into a cohesive, accessible, polished UI.

### 6.1 Complete Settings Consolidation & Clock Preferences

- [x] **P6-T01: Add Clock Preferences section to `SettingsModal.jsx` (P1)**
  - **Depends on:** `P1-T07`, `P2-T02`
  - **Scope:** Expose `clockSettings` controls in Settings:
    - Format selector: `12-hour` vs `24-hour`
    - Toggle: Show/hide seconds
    - Toggle: Show/hide date
    Persist changes to `chrome.storage.local` and reflect immediately in `Clock.jsx` across open tabs.
  - **Files:** `src/components/SettingsModal.jsx`, `src/components/Clock.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** Toggling any clock preference updates the live dashboard immediately and persists across restarts.

- [x] **P6-T02: Integrate Focus Mode toggle, status, and `BlocklistManager` into `SettingsModal.jsx`**
  - **Depends on:** `P2-T02`, `P4-T03`, `P4-T06`
  - **Scope:** Consolidate Profile, Wallpaper, Focus Mode & Blocklist (displaying live status and toggle alongside blocklist management), Clock, and Reset into clearly structured tabs or sections inside `SettingsModal.jsx`. Keep dashboard Focus Toggle and Settings Focus Toggle synchronized via shared state / `chrome.storage.onChanged`.
  - **Files:** `src/components/SettingsModal.jsx`, `src/pages/Dashboard.jsx`
  - **Done when:** All settings categories are accessible in one cohesive panel and stay synchronized with the dashboard.

### 6.2 Destructive Reset Controls with Confirmation

- [x] **P6-T03: Implement Reset section with explicit scope explanations and confirmation dialog**
  - **Depends on:** `P2-T06`, `P3-T04`, `P4-T05`, `P6-T02`
  - **Scope:** Add a Reset section in `SettingsModal.jsx` clearly explaining what each reset action affects (Reset Wallpaper to Default, Clear Completed Tasks, Clear All Tasks, Clear Website Blocklist, or Reset All Settings & Data). Require an explicit inline confirmation (`role="alertdialog"`) directly inside the selected reset row before executing any destructive action. Ensure modifying non-reset settings never silently deletes tasks or unrelated data, and preserve saved Quick Links across all reset actions (including Reset All Settings & Data).
  - **Files:** `src/components/SettingsModal.jsx`, `src/services/storage.js`, `src/services/wallpaper.js`
  - **Done when:** Canceling confirmation leaves all data untouched; confirming executes cleanly, reconciles blocking rules if blocklist/focusMode changed, cleans up IndexedDB wallpaper blobs if wallpaper reset, and preserves saved Quick Links.

### 6.3 UI States, Accessibility & Motion Polish

- [x] **P6-T04: Standardize loading, empty, error, and validation states**
  - **Depends on:** `P6-T01`, `P6-T02`, `P6-T03`
  - **Scope:** Audit Dashboard, Daily Focus, TaskList, Settings, Wallpaper upload, and Blocklist for smooth initial loading state (avoiding flash of wrong focus prompt or default name before storage resolves), clear empty states, and inline validation/error messages.
  - **Files:** `src/pages/Dashboard.jsx`, `src/components/*`
  - **Done when:** Initial render shows no jarring content flash and every error/empty path displays clean UI feedback.

- [x] **P6-T05: Keyboard accessibility, focus management, and contrast audit**
  - **Depends on:** `P6-T04`
  - **Scope:** Verify full keyboard navigation (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), trap or restore focus cleanly when `SettingsModal` opens/closes, ensure visible `:focus-visible` outlines, add descriptive `aria-label`s on icon-only buttons, and verify text contrast against both light and dark wallpapers (via subtle text shadows or card backdrops—without adding forbidden user overlay sliders).
  - **Files:** `src/styles/`, `src/components/*`, `src/pages/*`
  - **Done when:** Every interactive flow is 100% keyboard operable and readable over light, dark, and busy wallpapers.

- [x] **P6-T06: Polish transitions and Focus Mode motion restraint**
  - **Depends on:** `P4-T07`, `P6-T05`
  - **Scope:** Refine micro-transitions (modal open/close, task completion, hover/focus states) to remain restrained and smooth, while keeping the Focus Mode OFF->ON activation burst crisp, intentional, and `prefers-reduced-motion`-compliant.
  - **Files:** `src/styles/`, `src/components/FocusToggle.jsx`, `src/components/SettingsModal.jsx`
  - **Done when:** Animations feel cohesive, restrained outside Focus Mode activation, and stutter-free at common desktop resolutions.

### 6.4 Phase 6 Gate Verification

- [x] **P6-T07: Verify Phase 6 acceptance criteria & update `README.md`**
  - **Depends on:** `P6-T06`
  - **Scope:** Verify all Settings sections work seamlessly, destructive resets require confirmation, keyboard accessibility passes, responsive layouts hold at `1280x720` / `1440x900` / `1920x1080`, and `README.md` is current.
  - **Files:** `README.md`
  - **Done when:** All Phase 6 acceptance criteria pass.

---

## Phase 7 — QA, Optimization, and Release

**Goal:** Execute the full PRD Section 11 test plan, audit security/privacy/permissions, eliminate bugs and console errors, finalize `README.md`, and produce a verified production build loadable in Chrome Developer Mode.

### 7.1 Functional & Persistence Verification (PRD Section 11)

- [x] **P7-T01: Execute Dashboard, Profile, and Clock QA suite**
  - **Depends on:** `P6-T07`
  - **Scope:** Verify New Tab replacement, greeting time buckets, default `"MD Sameer"` name, display name editing + instant update, 12h/24h, seconds, date toggle, and responsive viewports.
  - **Done when:** All Dashboard & Clock test plan items pass.

- [x] **P7-T02: Execute Wallpaper original-quality & persistence QA suite**
  - **Depends on:** `P7-T01`
  - **Scope:** Test JPG, PNG, and WebP uploads, preview before apply, replace, reset to default, Chrome restart persistence, unsupported file types, oversized file / quota errors. Programmatically verify stored IndexedDB blob byte length, MIME type, and rendered `naturalWidth` × `naturalHeight` match the original file identically (zero compression/downscaling/recompression).
  - **Done when:** All Wallpaper test plan items and original-quality assertions pass.

- [x] **P7-T03: Execute Daily Focus & Tasks QA suite (including date rollover)**
  - **Depends on:** `P7-T01`
  - **Scope:** Test saving focus, multi-tab visibility, Chrome restart persistence, same-day editing, simulated midnight/next-local-date rollover prompting for a new focus, plus task creation, empty-title rejection, completion/uncompletion, deletion, restart persistence, and unfinished task survival across midnight.
  - **Done when:** All Daily Focus & Tasks test plan items pass.

- [x] **P7-T04: Execute Focus Mode, Blocklist, Service Worker, and Blocked Page QA suite**
  - **Depends on:** `P7-T01`
  - **Scope:** Test:
    - First-install default (`focusMode.enabled === false`).
    - OFF -> ON high-energy animation, `FOCUS MODE ACTIVE` indicator, non-replay on refresh, smooth OFF transition, `prefers-reduced-motion`.
    - Blocking independence (works immediately even if animation disabled or dashboard tab closed).
    - Adding/editing/enabling/disabling/removing domains while ON; adding individual/all default suggestions.
    - Subdomain matching (`instagram.com` blocks `www.instagram.com`, `help.instagram.com`; does NOT block `notinstagram.com`), invalid inputs, duplicate prevention.
    - Chrome restart + manual service worker termination (`chrome://serviceworker-internals`) followed by rule reconciliation check.
    - Blocked page displaying blocked domain, both motivational messages, Return to Focus Dashboard button, and zero redirect loops.
  - **Done when:** All Focus Mode, blocking, and blocked page test plan items pass.

### 7.2 Security, Privacy, Performance & Scope Audit

- [x] **P7-T05: Audit permissions, privacy, security, and out-of-scope guardrails**
  - **Depends on:** `P7-T02`, `P7-T03`, `P7-T04`
  - **Scope:** Verify:
    - Only minimal required permissions exist in `manifest.json` (no unused permissions).
    - Zero external network requests, analytics, or telemetry in Network tab.
    - No `eval`, `innerHTML`, or execution of user-supplied HTML/JS; no unsafe redirect destinations.
    - No sensitive user content logged to `console` in production.
    - Out-of-scope v1 features (auto wallpaper rotation, brightness/crop/position/overlay controls, cloud sync, Pomodoro, analytics, calendar, deadlines) are strictly absent.
  - **Done when:** Security, privacy, and scope checklist passes with zero violations.

- [x] **P7-T06: Fix discovered defects and optimize performance**
  - **Depends on:** `P7-T05`
  - **Scope:** Resolve any bugs, console warnings/errors, memory/ObjectURL leaks, or frame drops uncovered during QA. Verify fast New Tab render and clean service worker lifecycle.
  - **Done when:** Zero console errors/warnings in both Dashboard/Blocked pages and Service Worker DevTools across a full QA pass.

### 7.3 Documentation & Production Release Build

- [x] **P7-T07: Finalize `README.md` with documentation, permissions rationale, and limitations**
  - **Depends on:** `P7-T06`
  - **Scope:** Ensure `README.md` includes: overview, feature summary, tech stack, project structure, build/dev commands, step-by-step Chrome Developer Mode unpacked installation instructions, justification for every permission in `manifest.json`, and explicit blocking limitations from PRD Section 5.6 (cannot block alternative domains, VPNs, other browsers, or other devices).
  - **Files:** `README.md`
  - **Done when:** A new developer/user can build and load the extension from `README.md` alone without ambiguity.

- [x] **P7-T08: Produce and smoke-test final production build**
  - **Depends on:** `P7-T06`, `P7-T07`
  - **Scope:** Run clean production build (`npm run build`), load `dist/` fresh in Chrome Developer Mode (fresh profile / clean storage), and run a final P0 smoke check across New Tab, Greeting, Clock, Wallpaper, Daily Focus, Tasks, Focus Mode + Animation, Blocklist, Blocked Page, and Settings.
  - **Done when:** Clean `dist/` build passes all P0 acceptance criteria and is ready for release.

---

## Scope Guardrails (Do Not Implement in v1)

Per PRD Sections 1.3 and 13, do **not** implement any of the following in Version 1:
- Automatic wallpaper rotation or slideshow
- Wallpaper brightness, crop, position, or overlay-intensity controls
- Cloud accounts, login, or cross-device synchronization
- Pomodoro timer, focus session history, productivity analytics, calendar integration, or task categories/deadlines/schedules
