# Togglequack — Product Specification

## Overview

Togglequack is a Progressive Web App (PWA) time tracker. Users track time spent on tasks, tag them by project and label, and export date-grouped records to the clipboard via a customizable template for pasting into an external company portal.

---

## Architecture & Constraints

- **PWA** — installable to desktop, works fully offline
- **Storage** — IndexedDB only (all data local to the browser). Use a library (e.g., Dexie.js or idb) for ergonomic access
- **Stack** — Vite, vanilla JavaScript, ESLint, Prettier. No frontend frameworks or UI libraries
- **Multi-tab** — Use BroadcastChannel to keep timer state in sync across tabs, but keep the implementation simple (single source of truth in IndexedDB, broadcast invalidation events)

---

## Data Model

### Project

| Field     | Type    | Notes                                                         |
| --------- | ------- | ------------------------------------------------------------- |
| id        | string  | UUID                                                          |
| name      | string  | User-defined, unique                                          |
| color     | string  | Hex color code                                                |
| archived  | boolean | Archived projects hidden from picker but preserved in history |
| createdAt | number  | Timestamp                                                     |
| updatedAt | number  | Timestamp                                                     |

### Label

| Field     | Type    | Notes                             |
| --------- | ------- | --------------------------------- |
| id        | string  | UUID                              |
| name      | string  | User-defined, unique              |
| archived  | boolean | Same archive behavior as projects |
| createdAt | number  | Timestamp                         |
| updatedAt | number  | Timestamp                         |

### TimeEntry

| Field       | Type    | Notes                                                                                                                             |
| ----------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| id          | string  | UUID                                                                                                                              |
| description | string  | What the user is working on                                                                                                       |
| projectId   | string  | FK → Project. **Required**                                                                                                        |
| labelId     | string? | FK → Label. Optional                                                                                                              |
| startTime   | number  | Unix timestamp (ms)                                                                                                               |
| endTime     | number? | Unix timestamp (ms). Null while timer is running                                                                                  |
| date        | string  | ISO date (YYYY-MM-DD) of startTime. Used for grouping. If the timer runs past midnight, the entry still belongs to the start date |

### AppState (singleton record in IndexedDB)

| Field            | Type    | Notes                                    |
| ---------------- | ------- | ---------------------------------------- |
| activeEntryId    | string? | FK → TimeEntry. Null if no timer running |
| defaultProjectId | string? | Pre-selected project for new entries     |
| theme            | string  | "light" \| "dark"                        |
| exportTemplate   | string  | User's current template string           |

---

## Grouping Logic

Time entries that share the **same description, projectId, and labelId** are treated as **segments** of the same logical task. In the UI, these are visually grouped together under a single row, showing:

- The shared description, project, and label
- Each individual segment's start/end time
- The **total duration** across all segments

Each segment remains an independent `TimeEntry` record in IndexedDB. Grouping is purely a UI concern.

---

## Pages & UI

### Page 1: Tracker (Home)

#### Timer Section (top)

- **Description input** — free-text field for what the user is working on
- **Project picker** — dropdown/selector populated from non-archived projects. **Required.** Play button is disabled until a project is selected. Includes an inline "create new project" option
- **Label picker** — dropdown/selector populated from non-archived labels. Optional. Includes an inline "create new label" option
- **Play button** — starts the timer, creating a new TimeEntry with `startTime = now` and `endTime = null`
  - If a timer is already running, it auto-stops the current entry (sets its `endTime = now`) before starting the new one
- **Active timer display** — when a timer is running, show the description, project, label, and a live-updating elapsed time. Include a **stop button** to complete the entry
- **Persistence** — on app load, check `AppState.activeEntryId`. If set, resume displaying the running timer from the stored `startTime`. The elapsed time picks up where it left off, even after browser close/reopen

#### History Section (below timer)

- Time entries grouped by **date** (descending — most recent first)
- Within each date group, entries ordered **chronologically** (ascending)
- Entries with matching description + project + label are visually grouped as segments of one task
- Each entry/segment shows:
  - Description
  - Project name (with color indicator)
  - Label name (if present)
  - Start time, end time
  - Duration
  - For grouped entries: total duration across all segments
- **Inline editing** — each field (description, project, label, start time, end time) can be edited manually
- **Delete** — each entry can be individually deleted (one at a time, no bulk actions)
- **Copy button per date** — copies ALL records for that date to clipboard using the configured export template
- **Pagination** — date-based pagination. Load and render a rolling window of dates (e.g., last 7 days initially), with a "Load more" button or infinite scroll to fetch older dates. This avoids rendering the full history as data grows. Since records are grouped by date, paginating by date is natural and efficient

### Page 2: Settings / Config

#### Export Template

- A text area showing the current template
- Live preview showing what the output looks like with sample data
- **Reset to default** button that restores the built-in template
- Template syntax uses Handlebars-style syntax (see Export section below)

#### Project Management

- List all projects (active first, then archived)
- Create new project (name + color picker)
- Edit project (name, color)
- Archive / unarchive project
- Delete project (with confirmation — warn if entries reference it. Deleting a project does NOT delete associated entries; the entries retain the project name as a snapshot, or we reassign to a fallback. **Decision: entries retain a dangling reference; the UI shows the project name from the entry's historical snapshot or "Deleted Project" if unresolvable**)

#### Label Management

- Same CRUD + archive/unarchive flow as projects
- Same deletion behavior — entries retain historical reference

#### Default Project

- Dropdown to select a default project (pre-filled in the timer's project picker)

#### Theme Toggle

- Light / dark mode toggle (persisted to AppState)

#### Data Management

- **Export** — download all IndexedDB data as a JSON file
- **Import** — upload a JSON file to restore data (with confirmation / overwrite warning)

---

## Export & Clipboard

### Template Syntax

Uses Handlebars-style delimiters for familiarity and readability:

```
{{date}}          — the date (formatted per locale or YYYY-MM-DD)
{{#records}}      — begins the loop over each record for this date
  {{duration}}    — decimal hours (e.g., 1.5)
  {{project}}     — project name
  {{description}} — description text
  {{label}}       — label name (empty string if none)
{{/records}}
```

### Default Template

```
checkin {{date}}
{{#records}}
- {{duration}} hrs {{project}} {{description}} [{{label}}]
{{/records}}
```

### Export Behavior

When the user clicks the copy button for a date:

1. Gather all TimeEntries for that date, ordered chronologically
2. For grouped entries (same desc + project + label), produce **one record** with the total duration
3. Render the template with the data
4. Copy the result to the clipboard
5. Show a brief confirmation (e.g., toast notification)

---

## Visual Design

- **Accent color** — Yellow (#F5C518 or similar warm yellow)
- **Palette** — neutral shades (grays/off-whites for light mode, dark grays for dark mode) with yellow as the primary highlight/accent
- **Typography** — clean, system font stack
- **Layout** — single-column, mobile-friendly but desktop-primary since it's a PWA installed to desktop

---

## PWA Requirements

- Service worker for offline caching of app shell
- Web app manifest with app name, icons, theme color (yellow), display mode `standalone`
- Installable via browser's "Add to Home Screen" / "Install App" prompt

---

## Open Questions & Future Considerations

These are deferred but worth noting:

1. **Reports / analytics** — weekly/monthly summaries, time-per-project charts
2. **Keyboard shortcuts** — start/stop timer, quick project switch
3. **Notifications** — reminder if timer has been running for X hours
4. **Undo** — undo last delete / last stop
5. **Working hours / daily target** — show progress bar toward a daily goal
6. **Duration rounding** — round to nearest 15 min for billing
7. **Week start day** — Monday vs Sunday for any future weekly views
8. **Date format preference** — configurable in settings
