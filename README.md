# Calendar App

A zero-dependency, offline-first calendar app. No build tools, no frameworks — open `index.html` directly in any browser.

![Calendar App](https://img.shields.io/badge/status-ready-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue) ![Zero Dependencies](https://img.shields.io/badge/dependencies-zero-orange)

## Features

- **Month grid** — Fixed 6×7 layout, no layout shift when navigating months
- **Event CRUD** — Create, edit, and delete events via a clean modal form
- **Persistent storage** — Events saved to `localStorage`; survive page refresh
- **Two-tap delete** — Requires confirmation tap; no disruptive browser dialogs
- **Overflow label** — Cells with >3 events show a `+N more` label
- **Responsive** — Mobile bottom sheet, desktop centered card; FAB on mobile
- **Keyboard accessible** — All controls reachable via keyboard; ARIA labels throughout
- **Offline first** — Works with no internet connection, no server required

## Quick Start

```bash
git clone https://github.com/grownassman2k5-ctrl/calendar-app-demo.git
cd calendar-app-demo
open index.html   # macOS
# or just double-click index.html in Finder
```

No `npm install`. No build step. It just works.

## File Structure

```
calendar-app-demo/
├── index.html          # All markup — header, grid, modal, FAB
├── css/
│   └── styles.css      # Design tokens, grid, modal, responsive layout
├── js/
│   └── app.js          # All logic — storage, render, modal, CRUD, validation
└── tasks/
    └── todo.md         # Build checklist and decision log
```

## Data Model

Events are stored in `localStorage` under the key `calendarEvents` as a JSON array:

```json
[
  {
    "id": "1709123456789-4821",
    "title": "Team standup",
    "date": "2026-03-15",
    "startTime": "09:00",
    "endTime": "09:30",
    "description": "Optional notes",
    "color": "#3b82f6"
  }
]
```

| Field | Required | Notes |
|---|---|---|
| `id` | yes | `Date.now() + "-" + 4-digit-random` |
| `title` | yes | 1–100 chars |
| `date` | yes | `YYYY-MM-DD` — timezone-safe, matches `<input type="date">` natively |
| `startTime` | no | `HH:MM` 24-hour |
| `endTime` | no | Must be after `startTime` if both provided |
| `description` | no | Max 500 chars |
| `color` | no | Hex string, defaults to `#3b82f6` |

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Tab` | Move between interactive elements |
| `Enter` / `Space` | Open modal for focused day cell |
| `Escape` | Close modal |

## Browser Support

Any modern browser (Chrome, Firefox, Safari, Edge). No polyfills needed.

## License

MIT — do whatever you want with it.
