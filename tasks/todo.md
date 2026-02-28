# Calendar App — Task Log

## Goal
Build a zero-dependency, offline-first calendar app: month grid, event CRUD via modal, localStorage persistence, responsive layout.

## Risk Level
🟡 Medium — Multiple files, shared localStorage state, DOM manipulation, modal lifecycle. No backend, fully reversible.

## Tasks

### Phase 1 — Scaffold
- [x] T01 Create `index.html` — full semantic markup
- [x] T02 Create `css/styles.css` — CSS tokens + reset + `.hidden`
- [x] T03 Create `js/app.js` — CONSTANTS, STATE, STORAGE HELPERS

### Phase 2 — Calendar Render
- [x] T04 Implement DATE UTILITIES
- [x] T05 Implement `renderCalendar()` and `createDayCell()`
- [x] T06 Wire prev/next/today navigation handlers

### Phase 3 — Styling
- [x] T07 Style header and weekday labels
- [x] T08 Style cal-grid and cal-day cells
- [x] T09 Style modal overlay and card
- [x] T10 Style buttons, field errors, FAB

### Phase 4 — Modal and CRUD Logic
- [x] T11 Implement `openModal()`, `closeModal()`, `clearForm()`, `populateForm()`
- [x] T12 Wire day-cell click → `openModal(null, dateString)`
- [x] T13 Wire FAB click → `openModal(null, todayString())`
- [x] T14 Implement `validateForm()` and `renderErrors()`
- [x] T15 Implement form submit — create new event
- [x] T16 Implement `createEventChip()` and render chips in cells
- [x] T17 Implement edit flow — `openModal(eventId)`
- [x] T18 Implement edit save — update existing event
- [x] T19 Implement delete with two-tap confirmation

### Phase 5 — Polish
- [x] T20 Implement "+N more" overflow label
- [x] T21 Wire Escape key and overlay-backdrop click to `closeModal()`
- [x] T22 Responsive QA at 375px, 768px, 1280px
- [x] T23 Manual accessibility audit

## Open Questions
- None — plan approved before implementation.

---

## Review

### What Was Built
A zero-dependency, offline-first calendar app: month grid view with 42-cell fixed layout, event CRUD via a modal form, localStorage persistence, responsive design (mobile sheet / desktop centered card), FAB on mobile, keyboard navigation, and ARIA accessibility.

### Decisions Made
| Decision | Alternatives Considered | Why This One |
|---|---|---|
| Single IIFE in `app.js` | ES modules | Avoids CORS errors on `file://` protocol — runs from Finder without a dev server |
| `YYYY-MM-DD` string for all dates | `Date` objects in storage | Immune to timezone offset bugs; matches `<input type="date">` natively; serialises cleanly to JSON |
| Fixed 42-cell grid (6×7) | Variable row count | No layout shift when switching months; simpler render logic |
| `DocumentFragment` for grid render | Direct `innerHTML` | Single DOM reflow for all 42 cells — better performance |
| Max 3 chips + "+N more" | Scroll inside cell | Prevents awkward in-cell scroll; clean visual cap |
| Two-tap delete (no `window.confirm`) | `window.confirm()` dialog | `confirm()` is blocked in some environments and unstyled; in-UI confirmation is more consistent |
| Mobile-first sheet modal | Desktop-only centered modal | Sheet slides up from bottom on mobile (thumb-friendly); scales to centered card on ≥640px |
| `requestAnimationFrame` for focus | `setTimeout` | Ensures modal is painted before focus is applied — avoids focus on hidden element |

### Known Trade-offs
- No recurring events — would require a more complex data model and was out of scope.
- No drag-to-reschedule — CRUD via modal is sufficient for MVP.
- No multi-day events — each event maps to a single `date` string.
- Overflow "+N more" label opens a new "Add Event" modal on click (cell click handler) rather than an event list popup — acceptable for MVP, could be enhanced.

### Follow-up Items
- [ ] Recurring event support (weekly/monthly patterns)
- [ ] Drag-to-reschedule between cells
- [ ] Week and day view modes
- [ ] Export to `.ics` / import from calendar file
- [ ] "+N more" opens an event list popover instead of triggering add-modal
- [ ] Color-blind-friendly chip contrast check
