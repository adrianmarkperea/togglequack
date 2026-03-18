# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start Vite dev server
npm run build      # Production build (outputs to dist/)
npm run preview    # Preview production build
npm run lint       # ESLint on src/
npm run lint:fix   # Auto-fix ESLint violations
npm run format     # Prettier formatting
```

No test suite exists.

## Architecture

ToggleQuack is a local-first PWA time tracker — no backend, all data in IndexedDB via Dexie.

**Routing:** Hash-based (`#/` = tracker, `#/settings` = settings). Defined in `src/lib/router.js`, bootstrapped in `src/main.js`.

**Data layer (`src/db/`):**

- `database.js` — Dexie schema (projects, labels, timeEntries, appState tables)
- `app-state.js` — Singleton for global state: active timer entry, theme, export template
- `entries.js`, `projects.js`, `labels.js` — CRUD for each entity

**Components (`src/components/`):** Pure functions that accept a DOM container and render HTML via `innerHTML`. No virtual DOM or reactive framework — components re-render by calling their own render function.

**Multi-tab sync:** `src/lib/broadcast.js` wraps BroadcastChannel. When timer starts/stops or settings change, a message is broadcast so other open tabs can re-render.

**Template engine (`src/lib/template-engine.js`):** Handlebars-style renderer used for the export feature. Supports variables, conditionals, and iteration over time entries. The template is stored in app state (IndexedDB) and editable in settings.

**Export flow:** User selects a date → entries queried from DB → rendered through template → copied to clipboard via `src/lib/clipboard.js`.

## Key Conventions

- Components render as strings into `innerHTML` — avoid direct DOM manipulation in component files
- All persistent state goes through Dexie (no localStorage)
- CSS uses variables for theming (light/dark); yellow is the accent color
- PWA manifest and service worker are configured via `vite-plugin-pwa` in `vite.config.js`
