# Product Requirements Document (PRD)

# Focus Dashboard --- Chrome Extension

**Product:** Focus Dashboard\
**Platform:** Google Chrome (desktop)\
**Extension standard:** Chrome Manifest V3\
**Version:** 1.1\
**Default profile name:** MD Sameer\
**Development approach:** Incremental, phase-by-phase implementation\
**Implementation status:** Phases 1--7 implemented and verified (`npm test`: 43/43 passed; clean `dist/` production build ready)

------------------------------------------------------------------------

## 1. Product overview

### 1.1 Vision

Build a minimal, personalized productivity dashboard that replaces
Chrome's default New Tab page. It helps users set a daily intention,
manage tasks, and reduce distractions through optional website blocking.

### 1.2 Goals

-   Replace the default New Tab page with a personalized dashboard.
-   Prompt users to set one main focus each local calendar day and keep
    it visible all day.
-   Provide simple task creation, completion, and deletion.
-   Let users optionally block selected websites while Focus Mode is ON.
-   Allow users to upload, preview, replace, and reset their wallpaper.
-   Store preferences locally without requiring an account.

### 1.3 Out of scope for version 1

-   Automatic wallpaper rotation or slideshow.
-   Wallpaper brightness, crop, position, or overlay controls.
-   Cloud accounts or synchronization.
-   Pomodoro timer, productivity analytics, calendar integration, and
    task deadlines.

------------------------------------------------------------------------

## 2. Dashboard experience

The New Tab page should display: 1. Full-screen user-selected wallpaper.
2. Time-based greeting using the saved display name. 3. Live clock and
current date. 4. Daily focus prompt or saved focus. 5. Simple task list
(docked bottom-right frosted-glass widget on desktop). 6. Focus Mode
toggle and active/inactive status. 7. Settings icon. 8. Floating
right-side Quick Links toggle opening an animated glass drawer for
saving and launching important `http(s)` links locally.

Use a clean, modern, responsive layout with readable text over different
wallpapers.

### 2.1 Greeting

Default name: **MD Sameer**

Suggested local-time greeting: - 5:00 AM--11:59 AM: Good morning - 12:00
PM--4:59 PM: Good afternoon - 5:00 PM--8:59 PM: Good evening - 9:00
PM--4:59 AM: Welcome back

Users can change their display name in Settings. Update the greeting
immediately after saving.

### 2.2 Live clock and date

-   Display current local time and date.
-   Support 12-hour and 24-hour formats.
-   Optionally show seconds.
-   Update without refreshing the page.

------------------------------------------------------------------------

## 3. Daily focus

Every new local calendar day, ask:

**"What is your main focus today?"**

Provide a text input and Save Focus action. After saving, display the
text prominently as **Today's Main Focus**.

Requirements: - Users can create and edit their focus. - Keep saved
focus visible throughout the same local calendar day. - Persist it
across tab openings and browser restarts. - Do not clear it merely
because Chrome closes or restarts. - When the local calendar date
changes, show the prompt again. - Do not use a rolling 24-hour timer. -
Handle date changes while the dashboard remains open.

Suggested data: `dailyFocus: { text: string, localDate: "YYYY-MM-DD" }`

Compute the date using the device's local timezone. Compare the stored
date with the current local date on initialization and when the date
changes.

------------------------------------------------------------------------

## 4. Task management

Provide a lightweight task list.

Required actions: - Add a task. - Mark a task complete. - Mark a
completed task incomplete. - Delete a task. - Display an empty state
when there are no tasks.

Behavior: - Reject empty or whitespace-only titles. - Support Enter to
submit. - Visually distinguish completed tasks, e.g. checkmark and
strikethrough. - Persist tasks across browser sessions. - Do not
automatically delete unfinished tasks at midnight.

Each task should contain a unique ID, title, completion status, and
creation timestamp.

------------------------------------------------------------------------

## 5. Focus Mode and website blocking

### 5.1 Toggle behavior

Provide a clearly visible Focus Mode toggle.

**OFF** - All websites are accessible normally. - The extension's
website-blocking rules are not active.

**ON** - Enabled websites in the user's blocklist are blocked. - A
custom motivational blocked page is shown. - Other websites remain
accessible.

Focus Mode must be OFF on first installation.

### 5.1.1 High-energy activation animation --- REQUIRED

When the user switches Focus Mode from OFF to ON, trigger a
**high-energy, premium-quality animation** on the dashboard.

Requirements: - Make the transition energetic and satisfying, clearly
communicating that the user has entered Focus Mode. - Use a coordinated
combination of motion and visual effects such as a brief glow, light
sweep, pulse, or animated accent. The effect should feel polished and
intentional, not cluttered. - Display a clear **FOCUS MODE ACTIVE**
status after activation. - Use smooth transitions and avoid stutter;
target 60 FPS where practical. - Play the activation animation in
response to an actual OFF-to-ON toggle, not on every dashboard render or
tab refresh. - When switched OFF, use a smooth reverse transition and
clearly show the inactive state. - Respect the system/browser
reduced-motion preference with a reduced-motion alternative. - Animation
is visual feedback only. Website blocking must be activated by the
background service worker and must not depend on the animation starting,
finishing, or a dashboard tab remaining open. - Do not make the
animation interfere with the clock, tasks, focus text, or controls.

### 5.2 Blocklist management

Users must be able to: - Add websites using a domain or URL. - Edit
existing entries. - Remove entries. - Enable or disable individual
entries. - View and manage the complete list. - Add suggested sites
individually or add all suggestions.

Default suggestions: - Instagram --- `instagram.com` - YouTube ---
`youtube.com` - LinkedIn --- `linkedin.com` - Reddit --- `reddit.com` -
Facebook --- `facebook.com` - X --- `x.com` - Pinterest ---
`pinterest.com` - Netflix --- `netflix.com` - Twitch --- `twitch.tv` -
Snapchat --- `snapchat.com`

Suggestions must not become active blocking rules until added/enabled
and Focus Mode is ON.

### 5.3 Input validation and domain matching

Accept inputs such as `instagram.com`, `www.youtube.com`, and
`https://www.reddit.com/r/example`.

Requirements: - Trim whitespace and normalize hostnames to lowercase. -
Parse full URLs and store a normalized hostname/domain rule. - Reject
invalid hostnames and unsupported protocols. - Prevent duplicates after
normalization. - Match the configured hostname and its subdomains. - Do
not block unrelated domains that merely contain the same text. - Show
clear validation messages.

Example: `instagram.com` matches `www.instagram.com` and
`help.instagram.com`, but not `notinstagram.com`.

### 5.4 Blocking implementation

Use Chrome Manifest V3's `declarativeNetRequest` API. Do not implement
site-wide blocking solely through JavaScript in the New Tab page.

The background service worker should manage dynamic rules based on saved
Focus Mode state and enabled blocklist entries.

Requirements: - Apply blocking rules only while Focus Mode is ON. -
Remove/disable the extension's blocking rules when Focus Mode is OFF. -
Update rules when the blocklist changes. - Reconcile browser rules with
saved settings after installation, browser startup, and service-worker
restart. - Avoid duplicate, stale, or conflicting rules. - Respect
Chrome's current dynamic rule limits. - Keep blocking independent of
whether a New Tab page is open. - The toggle should update the saved
state and blocking rules independently of dashboard animation.

Use the least-privilege permission model. Verify exact permission and
host-access requirements against current Chrome Extension API
documentation.

Implemented MV3 details: - Dynamic rules use `requestDomains` with
`main_frame` redirects to `/blocked.html?domain=<domain>` and block
subresources (`sub_frame`, `script`, `xmlhttprequest`, `media`,
`websocket`, `other`) so Service Worker--cached sites (such as YouTube)
cannot load feeds or media while Focus Mode is ON. - `host_permissions`
(`http://*/*`, `https://*/*`) and `web_accessible_resources`
(`blocked.html`) are declared as required by Chrome MV3 for dynamic
`extensionPath` redirects. - Dashboard toggles and blocklist edits
notify `background.js` via `FOCUSBOARD_RECONCILE_RULES` in addition to
`chrome.storage.onChanged`.

### 5.5 Custom motivational blocked page

When a configured website is blocked, show an extension-owned page
instead of presenting a browser network error as the intended
experience.

Messages: 1. **"There Is No Tomorrow."** 2. **"Be disciplined: do what
you hate to do, but do it like you love it."**

Requirements: - Select one message for each blocked-page display. -
Display the blocked website's domain. - Use a clean, full-screen
motivational design. - Provide an action to return to the Focus
Dashboard. - Avoid redirect loops and unsafe redirect destinations. - Do
not automatically send the user to an unrelated website.

Verify that the chosen redirect/interstitial approach is supported by
Manifest V3 and `declarativeNetRequest`. If the exact approach is not
supported, document the limitation and implement the closest supported
extension-owned interstitial.

### 5.6 Blocking limitations

The extension can block configured domains in Chrome, but cannot
guarantee blocking equivalent content through alternative domains, VPNs,
other browsers, or other devices. Do not claim otherwise.

------------------------------------------------------------------------

## 6. Wallpaper --- original quality required

Wallpaper functionality should remain simple: users control when to
change the image, but there are no advanced editing controls.

Requirements: - Upload a wallpaper from the user's device through
Settings. - Preview the selected image before applying it. - Change or
replace the wallpaper at any time. - Provide a reset-to-default
option. - Save the selected wallpaper locally. - Preserve it after
Chrome restarts. - Support common formats such as JPG/JPEG, PNG, and
WebP. - Validate file type and impose a clearly communicated
file-size/storage limit. - Handle missing or unreadable image data
gracefully.

### Original image quality requirement

**Keep the image full quality; do not compress uploads.** - Do not
compress, downscale, resize, or recompress uploaded wallpaper images. -
Preserve the original file bytes and image dimensions where technically
possible. - Store the original image blob/file locally; IndexedDB is
preferred for larger image blobs when appropriate. Store only the asset
identifier and metadata in `chrome.storage.local` if needed. - Do not
silently reduce image quality to fit storage limits. - If an image
exceeds the supported file-size or available storage limit, show a clear
explanation and ask the user to choose another file. - Verify during
testing that the stored wallpaper retains its original dimensions and
quality.

Do not implement automatic rotation, wallpaper collections, scheduled
changes, brightness sliders, custom crop/position controls,
overlay-intensity controls, or other advanced wallpaper customization.

------------------------------------------------------------------------

## 7. Settings

Provide a settings icon that opens a clean modal, panel, or settings
page.

### 7.1 Profile

-   Edit display name.
-   Save changes and update greeting immediately.

### 7.2 Wallpaper

-   Upload and preview an image.
-   Apply or replace the current wallpaper.
-   Restore the default wallpaper.
-   Preserve original image quality; do not compress uploads.

### 7.3 Focus Mode and blocklist

-   Enable/disable Focus Mode.
-   Show current status.
-   Add, edit, remove, and enable/disable blocklist entries.
-   Add default suggestions individually or together.

### 7.4 Clock

-   Select 12-hour or 24-hour format.
-   Show/hide seconds.
-   Show/hide date.

### 7.5 Reset

-   Explain what will be reset.
-   Ask for confirmation before destructive actions (rendered inline on
    the selected reset item).
-   Do not silently delete tasks or unrelated user data when changing a
    setting.
-   Preserve saved Quick Links across all reset actions (including Reset
    All Settings & Data).

------------------------------------------------------------------------

## 8. Technical architecture

### 8.1 Recommended stack

  -----------------------------------------------------------------------
  Layer                               Recommendation
  ----------------------------------- -----------------------------------
  Extension platform                  Chrome Extension Manifest V3

  UI                                  React

  Language                            JavaScript or TypeScript

  Build tool                          Vite

  Styling                             CSS or Tailwind CSS

  Preferences                         `chrome.storage.local`

  Website blocking                    `declarativeNetRequest`

  Background logic                    Extension service worker

  Wallpaper assets                    IndexedDB for original image blobs,
                                      if appropriate
  -----------------------------------------------------------------------

### 8.2 Suggested project structure

``` text
focus-dashboard/
├── public/
│   └── icons/
├── src/
│   ├── components/
│   │   ├── Clock.jsx
│   │   ├── Greeting.jsx
│   │   ├── DailyFocus.jsx
│   │   ├── TaskList.jsx
│   │   ├── FocusToggle.jsx
│   │   ├── QuickLinksDrawer.jsx
│   │   ├── SettingsModal.jsx
│   │   ├── WallpaperSettings.jsx
│   │   └── BlocklistManager.jsx
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   └── BlockedPage.jsx
│   ├── services/
│   │   ├── storage.js
│   │   ├── blocking.js
│   │   ├── quickLinks.js
│   │   ├── wallpaper.js
│   │   └── focus.js
│   ├── hooks/
│   │   ├── useClock.js
│   │   └── useTasks.js
│   ├── styles/
│   ├── App.jsx
│   ├── blocked.jsx
│   └── main.jsx
├── background.js
├── blocked.html
├── index.html
├── manifest.json
├── package.json
└── vite.config.js
```

The coding agent may adjust the structure when justified, while keeping
UI, storage, and blocking logic modular.

### 8.3 Manifest V3 capabilities

Expected capabilities: - `chrome_url_overrides` to replace New Tab. -
`chrome.storage` for preferences and tasks. - `declarativeNetRequest`
for blocking. - Background service worker to manage rules.

Request only required permissions. Document any host permissions and why
they are necessary.

### 8.4 Suggested local data model

``` js
{
  profile: { name: "MD Sameer" },
  dailyFocus: { text: "", localDate: "" },
  tasks: [],
  quickLinks: [],
  focusMode: { enabled: false },
  blocklist: [],
  clockSettings: {
    format: "12-hour",
    showSeconds: false,
    showDate: true
  },
  wallpaper: { assetId: null }
}
```

A blocklist entry:

``` js
{
  id: "unique-id",
  domain: "instagram.com",
  enabled: true,
  createdAt: 0
}
```

Store the original wallpaper blob separately in IndexedDB when
appropriate; use `assetId` to reference it. Never silently recompress or
resize the uploaded image.

------------------------------------------------------------------------

## 9. Non-functional requirements

### Performance

-   Render the dashboard quickly.
-   Avoid unnecessary network requests.
-   Load the original wallpaper efficiently without altering its
    quality.
-   Keep animations smooth; target 60 FPS where practical.
-   Avoid unnecessary service-worker activity.

### Privacy

-   No account creation required.
-   No analytics or tracking by default.
-   No transmission of focus text, tasks, or wallpaper to external
    servers.
-   Store personal data locally.

### Reliability

-   Preferences survive browser restarts.
-   Blocking rules remain synchronized with saved settings.
-   Service-worker restarts do not leave stale blocking state.
-   Storage and image errors are handled gracefully.
-   Focus reset uses local calendar dates, not a fixed 24-hour timer.
-   Blocking must not depend on dashboard animation state.

### Accessibility

-   Keyboard-accessible controls.
-   Visible focus states.
-   Sufficient text contrast.
-   Accessible labels for buttons and inputs.
-   Respect reduced-motion preferences.

------------------------------------------------------------------------

## 10. Phased development plan

Build one phase at a time. Implement, test, and review each phase before
moving to the next.

### Phase 1 --- Project setup and dashboard foundation

**Tasks** 1. Initialize React and Vite. 2. Configure Manifest V3. 3.
Implement the New Tab override. 4. Build the dashboard layout. 5. Add
personalized greeting. 6. Add live clock and date. 7. Add default
background. 8. Implement responsive styling.

**Deliverables:** Loadable extension, working New Tab replacement,
greeting, and clock.

**Acceptance criteria:** New Tab displays the dashboard; greeting
defaults to MD Sameer; clock updates; layout works at common desktop
resolutions.\
**Status:** Completed.

### Phase 2 --- Profile and wallpaper

**Tasks** 1. Add Settings entry point. 2. Implement display-name
editing. 3. Implement wallpaper upload and preview. 4. Allow wallpaper
replacement at any time. 5. Add reset-to-default wallpaper. 6. Persist
the original uploaded image locally without compression, downscaling,
resizing, or recompression. 7. Add clear handling for unsupported file
types, file-size limits, and storage errors.

**Deliverables:** Editable profile and working wallpaper upload,
preview, replacement, and reset.

**Acceptance criteria** - User can change their name and see the
greeting update. - User can upload, preview, and replace wallpaper. -
Original file quality and dimensions are preserved; no compression is
applied. - If the image exceeds supported limits, a clear error is shown
instead of silently degrading it. - Wallpaper remains after Chrome
restarts. - No automatic rotation or advanced wallpaper controls are
present.\
**Status:** Completed (including clock-tick isolation fix so typing in
Display Name never loses focus).

### Phase 3 --- Daily focus and task manager

**Tasks** 1. Build daily focus prompt. 2. Save focus text and local
calendar date. 3. Display saved focus throughout the day. 4. Allow
editing. 5. Detect a new local calendar day and show a fresh prompt. 6.
Implement task creation, completion, uncompletion, and deletion. 7.
Persist tasks.

**Deliverables:** Daily focus feature and persistent task list.

**Acceptance criteria:** Focus persists during its local date and across
browser restarts; a new local date prompts for a new focus; tasks can be
added, completed, reopened, deleted, and persist.\
**Status:** Completed (floating glass pill Daily Focus + docked
bottom-right glass Task Manager + `visibilitychange`/`focus` clock sync).

### Phase 4 --- Focus Mode, animation, and blocklist

**Tasks** 1. Build Focus Mode toggle. 2. Implement high-energy ON
activation animation and smooth OFF transition. 3. Display
`FOCUS MODE ACTIVE` after activation. 4. Respect reduced-motion
preferences. 5. Build website input and validation. 6. Normalize domains
and prevent duplicates. 7. Add default website suggestions. 8. Implement
add, edit, remove, and per-entry enable/disable. 9. Implement dynamic
blocking rules. 10. Apply rules only while Focus Mode is ON. 11. Remove
the extension's blocking rules when Focus Mode is OFF. 12. Ensure
blocking activation is independent of animation state/completion. 13.
Reconcile saved state and browser rules on startup and service-worker
events.

**Deliverables:** Animated Focus Mode, editable local blocklist, and
conditional website blocking.

**Acceptance criteria** - Focus Mode is OFF on first install. -
Switching ON triggers the high-energy animation and shows the active
indicator. - Animation is not replayed on every render or tab refresh. -
Switching OFF reverses the visual state smoothly. - Reduced-motion
preference is respected. - Blocking takes effect independently of
animation and works without an open dashboard tab. - OFF means
configured websites remain accessible. - ON blocks enabled configured
domains and their subdomains. - Adding/removing entries updates rules
correctly. - Unrelated domains are not blocked. - Rules remain
consistent after browser restart.\
**Status:** Completed (expanded DNR subresource blocking for Service
Worker--cached sites, `FOCUSBOARD_RECONCILE_RULES` worker ping, and
floating right-side `QuickLinksDrawer` with Focus-Mode-style open
animation).

### Phase 5 --- Motivational blocked page

**Tasks** 1. Implement extension-owned blocked page. 2. Display blocked
domain. 3. Support both specified motivational messages. 4. Add
return-to-dashboard action. 5. Implement safe navigation and loop
prevention. 6. Verify the redirect/interstitial architecture against
Manifest V3 constraints.

**Deliverables:** Custom motivational blocked experience.

**Acceptance criteria:** Blocked navigation shows the extension page;
both messages are supported; blocked domain is displayed; return action
works; no redirect loops occur.\
**Status:** Completed (verified MV3 `host_permissions` `http://*/*`,
`https://*/*` + `web_accessible_resources` for `blocked.html`
`extensionPath` redirects).

### Phase 6 --- Settings integration and polish

**Tasks** 1. Consolidate profile, wallpaper, clock, and blocklist
settings. 2. Add confirmation for destructive reset actions. 3. Add
loading, empty, and validation states. 4. Improve responsive behavior
and keyboard accessibility. 5. Polish transitions, including Focus Mode
activation/deactivation. 6. Ensure motion remains smooth and restrained
outside the deliberate activation effect.

**Deliverables:** Complete settings experience and polished dashboard.

**Acceptance criteria:** Preferences are accessible in Settings, changes
persist and appear immediately, destructive actions require
confirmation, and the UI remains usable at supported desktop sizes.\
**Status:** Completed (4-tab `SettingsModal`, inline reset confirmations
preserving Quick Links, keyboard focus trap, and hydration fade-in).

### Phase 7 --- QA, optimization, and release

**Tasks** 1. Test dashboard features. 2. Test storage and wallpaper
persistence. 3. Verify wallpaper bytes/dimensions/quality are not
altered by the upload pipeline. 4. Test midnight/date rollover. 5. Test
blocking and unblocking. 6. Test Focus Mode animation, reduced-motion
behavior, and active-state feedback. 7. Test service-worker and browser
restarts. 8. Test domain matching and validation. 9. Verify permissions.
10. Fix critical bugs and console errors. 11. Prepare README and
installation instructions. 12. Produce a loadable production build.

**Deliverables:** Tested extension build and README.

**Acceptance criteria:** All P0 requirements pass; no unintended
blocking; no unnecessary permissions; user data persists; extension
loads through Chrome Developer Mode.\
**Status:** Completed (`43/43` Vitest QA/unit tests passing, static
security/privacy/compression audit clean, `README.md` finalized, clean
`dist/` build generated; final Chrome Developer Mode smoke check ready
on `dist/`).

------------------------------------------------------------------------

## 11. Test plan

### Dashboard

-   Open a new tab and verify the dashboard appears.
-   Verify greeting and clock.
-   Change display name and verify greeting updates.
-   Test common viewport sizes.

### Wallpaper

-   Upload a valid image.
-   Preview and apply it.
-   Replace it with another image.
-   Verify stored image dimensions and quality match the original
    upload.
-   Verify no compression, resizing, downscaling, or recompression
    occurs.
-   Test clear error handling for unsupported or oversized files/storage
    limits.
-   Restart Chrome and verify persistence.
-   Reset to default.

### Daily focus

-   Save a focus.
-   Open multiple tabs and verify it remains visible.
-   Restart Chrome and verify it remains.
-   Simulate a new local date and verify a fresh prompt.
-   Edit the focus on the same date.

### Tasks

-   Add multiple tasks.
-   Complete and uncomplete tasks.
-   Delete tasks.
-   Restart Chrome and verify persistence.
-   Attempt to add an empty task.

### Focus Mode and website blocking

-   OFF: verify configured websites are accessible.
-   Switch ON: verify the high-energy animation and `FOCUS MODE ACTIVE`
    indicator.
-   Verify blocking does not wait for or depend on the animation.
-   Verify reduced-motion behavior.
-   Add a domain while ON and verify it becomes blocked.
-   Remove a domain while ON and verify access returns.
-   Switch OFF and verify all configured sites are accessible.
-   Restart Chrome and verify the intended state is restored.
-   Test parent domains, subdomains, unrelated domains, invalid entries,
    and duplicates.

### Blocked page

-   Verify both motivational messages.
-   Verify blocked domain label.
-   Verify return-to-dashboard action.
-   Verify no redirect loops or unintended redirects.

------------------------------------------------------------------------

## 12. Security and privacy

-   Use official Chrome extension APIs.
-   Follow least-privilege permissions.
-   Validate and normalize user-provided domains.
-   Validate uploaded image type and size.
-   Do not execute user-provided HTML or JavaScript.
-   Prevent unsafe redirect targets.
-   Do not transmit personal data to external services.
-   Avoid logging sensitive user content.
-   Handle storage failures without corrupting existing settings.

------------------------------------------------------------------------

## 13. Future enhancements --- not part of version 1

Potential later features: - Pomodoro timer. - Focus session history. -
Daily/weekly productivity summaries. - Task categories and deadlines. -
Optional focus schedules. - Calendar integration. - Backup and restore.

Do not build these unless explicitly requested after version 1.

------------------------------------------------------------------------

## 14. Final release scope and priorities

  -----------------------------------------------------------------------
  Feature                             Priority
  ----------------------------------- -----------------------------------
  New Tab replacement                 P0

  Full-screen wallpaper               P0
  upload/change/reset with original   
  quality preserved                   

  Personalized greeting               P0

  Live clock and date                 P0

  Daily focus prompt and reset        P0

  Task management                     P0

  Focus Mode toggle                   P0

  High-energy Focus Mode ON animation P0

  Custom website blocklist            P0

  Default website suggestions         P0

  Blocking only while Focus Mode is   P0
  ON                                  

  Motivational blocked page           P0

  Settings panel                      P0

  Local persistence                   P0

  Clock preferences                   P1

  Productivity analytics              P2
  -----------------------------------------------------------------------

P0 = required for initial release. P1 = useful improvement. P2 = future
enhancement.

------------------------------------------------------------------------

## 15. Instructions to the AI coding agent

1.  Implement the product phase by phase.
2.  Do not attempt the entire extension in one large code-generation
    step.
3.  Before each phase, identify dependencies and explain the planned
    implementation briefly.
4.  Implement only the current phase.
5.  Run relevant tests and verify acceptance criteria.
6.  Report completed work, files changed, tests run, and known
    limitations.
7.  Do not proceed to the next phase until the current phase is working.
8.  Use Manifest V3 and current supported Chrome APIs.
9.  Keep UI, storage, and blocking logic modular.
10. Do not request unnecessary permissions.
11. Do not add unrequested features.
12. Update README documentation as development progresses.

### Final expected outcome

A fully functional Chrome New Tab productivity dashboard with a
personalized greeting and live clock, a user-changeable full-screen
wallpaper stored at original quality, a daily focus prompt that resets
on the next local calendar day, a persistent task list, optional Focus
Mode with a user-managed website blocklist, a high-energy Focus Mode
activation animation, a custom motivational blocked page, and local data
persistence.

**Product philosophy:**\
\> There Is No Tomorrow. Make Today Count.
