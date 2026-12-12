# AI-Powered FocusBoard Chrome Extension

> **Open a new tab. Remember what matters. Get back to work.**

FocusBoard is a minimal, privacy-first Chrome productivity dashboard
built with **Chrome Extension Manifest V3**. It replaces Chrome's
default New Tab page with a calm workspace that helps you set a daily
priority, manage tasks, access important links, and stay away from
distracting websites.

------------------------------------------------------------------------

## The Problem

A browser is supposed to be a tool for getting things done. But for many
of us, opening it can become the beginning of a distraction loop.

You open Chrome to complete one task. A few seconds later, you're
checking social media, watching a video, or jumping between websites.
You may have a to-do list somewhere, but it isn't visible when you need
it most. Your priorities get buried beneath a growing collection of
tabs, notifications, and tempting distractions.

**The real problem isn't a lack of productivity tools. It's that the
tools and reminders that help us stay focused are often out of sight at
the exact moment we need them.**

### The Goal

I wanted to turn the browser's most frequently visited starting
point---the New Tab page---into a small daily productivity space.

Instead of opening a blank page and immediately drifting into
distractions, I wanted to see my priority, know what needs to get done,
reach my essential links quickly, and have a way to temporarily block
websites that pull me off track.

That idea became **FocusBoard**: a focused, personal dashboard designed
to make intentional browsing the default.

------------------------------------------------------------------------

## What FocusBoard Does

### Core Dashboard

-   **Personalized greeting and live clock** --- Displays a time-based
    greeting using your saved name, alongside a live clock. Supports
    12-hour and 24-hour formats, optional seconds, and optional date
    visibility.
-   **Daily Focus** --- Prompts you to identify your main priority for
    the day. Your focus stays visible across tabs, can be edited during
    the day, and resets automatically on the next local calendar day.
-   **Task Manager** --- A compact, frosted-glass task card docked at
    the bottom-right. Add tasks with `Enter`, mark them complete, delete
    them, and keep them saved across browser sessions and midnight.

### Focus and Distraction Control

-   **Focus Mode** --- A dashboard toggle that starts OFF on first
    install. Turning it ON triggers a smooth activation animation and
    displays a clear **FOCUS MODE ACTIVE** state.
-   **Website blocklist** --- Add domains or full URLs, with validation,
    normalization, and duplicate prevention. Enable or disable
    individual entries.
-   **Quick-add suggestions** --- Add commonly distracting websites from
    a built-in list: Instagram, YouTube, LinkedIn, Reddit, Facebook, X,
    Pinterest, Netflix, Twitch, and Snapchat.
-   **Motivational blocked page** --- When Focus Mode is ON, enabled
    blocked websites redirect to a custom page showing the blocked
    domain, a motivational reminder, and a button to return to the
    FocusBoard dashboard.
-   **Reduced-motion support** --- The activation animation respects the
    user's `prefers-reduced-motion` setting.

### Personalization and Convenience

-   **Quick Links drawer** --- A slide-out panel for saving and opening
    important `http(s)` links in one click. Quick Links are preserved
    even when dashboard data is reset.
-   **Custom wallpaper** --- Upload JPG, PNG, or WebP images up to 25
    MB. Preview before applying, replace the image whenever you want, or
    restore the default wallpaper.
-   **Original-quality image storage** --- Wallpaper images are stored
    locally as raw blobs in IndexedDB, without compression or resizing.
-   **Tabbed settings** --- Four organized sections: Profile & Clock,
    Wallpaper, Focus & Blocklist, and Reset.
-   **Safe reset controls** --- Destructive actions explain what will be
    affected and require inline confirmation before proceeding.

------------------------------------------------------------------------

## How It Works

FocusBoard brings the most useful parts of a productivity workspace into
the page you see whenever you open a new Chrome tab.

1.  **Start with intention:** Your greeting, clock, and Daily Focus make
    your priority visible.
2.  **Organize the work:** Add tasks and keep them available as you move
    between tabs.
3.  **Reduce temptation:** Switch on Focus Mode and block selected
    distracting websites.
4.  **Keep essentials close:** Use Quick Links to reach important
    destinations without searching for them.
5.  **Make it yours:** Customize your profile, clock, and wallpaper in
    Settings.

------------------------------------------------------------------------

## Built With

  -----------------------------------------------------------------------
  Area                                Technologies
  ----------------------------------- -----------------------------------
  Frontend                            HTML, CSS, JavaScript, React 18

  Build tooling                       Vite 5

  Browser platform                    Chrome Extension Manifest V3

  Chrome APIs                         `chrome_url_overrides`,
                                      `chrome.storage.local`,
                                      `declarativeNetRequest`

  Background processing               Manifest V3 Background Service
                                      Worker

  Local image storage                 IndexedDB

  Testing                             Vitest

  Runtime / package tooling           Node.js, npm
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Development Workflow

The project was developed in structured phases, using a product
requirements document and a task breakdown to keep implementation
focused and verifiable.

### Planning

-   **`FocusBoard_PRD.md`** --- Created with ChatGPT to define product
    goals, requirements, privacy principles, and project scope.
-   **`tasks.md`** --- Created with Antigravity to break the
    requirements into atomic tasks, organized by dependencies and
    implementation phases.

### Seven Implementation Phases

  -----------------------------------------------------------------------
  Phase                               Scope
  ----------------------------------- -----------------------------------
  1                                   Project setup, Manifest V3 New Tab
                                      override, greeting, and live clock

  2                                   Settings modal, display-name
                                      editor, and original-quality
                                      IndexedDB wallpaper

  3                                   Daily Focus with local calendar-day
                                      rollover and persistent Task
                                      Manager

  4                                   Focus Mode toggle, activation
                                      animation, website blocklist, and
                                      Quick Links drawer

  5                                   Custom motivational blocked page
                                      and Manifest V3
                                      `declarativeNetRequest` redirects

  6                                   Tabbed Settings integration, inline
                                      reset confirmations, and
                                      accessibility polish

  7                                   End-to-end QA, security and privacy
                                      audit, and production build
  -----------------------------------------------------------------------

### Quality Checks

-   **43 automated tests passing** across 8 Vitest test files.
-   Production extension compiled into the `dist/` directory.
-   Security and privacy review completed as part of the final QA phase.

------------------------------------------------------------------------

## Install FocusBoard in Chrome

The repository contains the extension source code; the generated `dist/`
folder is not included. Build it once before loading the extension. You
need Node.js and npm for this step.

1.  Clone or download this repository.
2.  Open a terminal at the repository root and run:

    ``` bash
    cd Focusboard_Extention
    npm ci
    npm run build
    ```

3.  Open Google Chrome and navigate to `chrome://extensions`.
4.  Enable **Developer mode** using the toggle in the top-right corner.
5.  Select **Load unpacked**.
6.  Choose **`Focusboard_Extention/dist/`**. It contains `manifest.json`
    directly inside it after the build.
7.  Open a new Chrome tab. FocusBoard should now appear.

> **Tip:** If Chrome reports that the manifest cannot be found, make
> sure you selected the `dist/` folder itself---not the repository root
> or the `Focusboard_Extention/` source folder.

------------------------------------------------------------------------

## Build from Source

### Prerequisites

-   Google Chrome
-   Node.js and npm

### Setup

Clone or download the repository, then open a terminal at the repository
root and enter the extension project directory:

``` bash
cd Focusboard_Extention
npm ci
```

### Run the Tests

``` bash
npm test
```

This runs the 8 Vitest test files, containing **43 automated tests**.

### Create a Production Build

``` bash
npm run build
```

Vite generates the production extension in the `dist/` directory. Load
that folder into Chrome using the steps above.

------------------------------------------------------------------------

## Privacy and Permissions

**FocusBoard is designed to keep personal productivity data on your
device.**

-   No user accounts.
-   No analytics.
-   No external network requests made by the extension.
-   Preferences, Daily Focus, tasks, Quick Links, blocklist data, and
    wallpaper images are stored locally.

### Permissions

  -----------------------------------------------------------------------
  Permission                          Why it is needed
  ----------------------------------- -----------------------------------
  `storage`                           Stores preferences, tasks, Daily
                                      Focus, Quick Links, and blocklist
                                      settings locally.

  `declarativeNetRequest`             Applies website-blocking rules and
                                      redirects enabled blocked sites
                                      while Focus Mode is ON.

  `host_permissions` for `http://*/*` Allows the extension to apply
  and `https://*/*`                   blocking rules to websites across
                                      HTTP and HTTPS.
  -----------------------------------------------------------------------

Website blocking uses Chrome's Manifest V3 `declarativeNetRequest`
capability. The extension redirects matching requests to its own local
`blocked.html` page when Focus Mode is enabled.

------------------------------------------------------------------------

## Project Structure

A simplified view of the important project files and output:

``` text
FocusBoard/
├── manifest.json
├── package.json
├── index.html
├── src/
│   └── ...
├── public/
│   └── ...
├── FocusBoard_PRD.md
├── tasks.md
└── dist/
    ├── manifest.json
    └── ...
```

The exact source layout may vary as the project evolves. The key
requirement for loading the built extension is that `dist/manifest.json`
exists directly inside the `dist/` folder.

------------------------------------------------------------------------

## What I Learned

Building FocusBoard gave me practical experience taking an idea from a
problem statement to a working software product. Along the way, I worked
with:

-   Chrome Extension Manifest V3 and browser APIs.
-   React-based interface development and Vite builds.
-   Local persistence using `chrome.storage.local` and IndexedDB.
-   Website blocking and redirects with `declarativeNetRequest`.
-   Breaking a product specification into phased development tasks.
-   Writing automated tests with Vitest.
-   Accessibility considerations, including reduced-motion support.
-   QA, privacy review, and production build validation.

Most importantly, this project taught me how to think beyond individual
UI components and build a complete product around a real everyday
problem.

------------------------------------------------------------------------

## A Personal Note

FocusBoard started with a simple frustration: I wanted to use my browser
without letting it decide where my attention went.

It became my first real piece of software---something I built, tested,
and now use every day.

**The idea is simple: make your priority the first thing you see, not
your next distraction.**

------------------------------------------------------------------------

*Built with focus. Designed for intentional browsing.*
