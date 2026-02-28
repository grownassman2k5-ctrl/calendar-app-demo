/* =============================================================
   Calendar App — app.js
   Zero-dependency, offline-first. Single IIFE to avoid
   ES-module CORS issues on file:// protocol.
   ============================================================= */
(function () {
  'use strict';

  /* ===========================================================
     1. CONSTANTS
     =========================================================== */
  const STORAGE_KEY = 'calendarEvents';

  const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const MAX_CHIPS = 3; // chips per cell before "+N more"

  /* ===========================================================
     2. STATE
     =========================================================== */
  const today = new Date();
  const state = {
    currentYear:  today.getFullYear(),
    currentMonth: today.getMonth(),  // 0-based
    editingId:    null,              // null = add mode, string = edit mode
  };

  /* Delete confirmation state — lives outside the form */
  let deleteConfirming = false;
  let deleteResetTimer = null;

  /* ===========================================================
     3. STORAGE HELPERS
     =========================================================== */
  function getEvents() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return []; // corrupt data → recover gracefully
    }
  }

  function saveEvents(events) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }

  function generateId() {
    const rand = Math.floor(Math.random() * 9000) + 1000; // 1000–9999
    return Date.now() + '-' + rand;
  }

  /* ===========================================================
     4. DATE UTILITIES
     =========================================================== */

  /** Returns YYYY-MM-DD string for a given Date object (local timezone). */
  function toDateString(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Today's date as YYYY-MM-DD. */
  function todayString() {
    return toDateString(new Date());
  }

  /** Number of days in a given month. month is 0-based. */
  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  /** Day-of-week (0=Sun) for the 1st of the month. month is 0-based. */
  function firstDayOfMonth(year, month) {
    return new Date(year, month, 1).getDay();
  }

  /** True if two YYYY-MM-DD strings represent the same calendar date. */
  function isSameDay(dateStrA, dateStrB) {
    return dateStrA === dateStrB;
  }

  /** Build a YYYY-MM-DD string from numeric year/month/day. month is 0-based. */
  function buildDateString(year, month, day) {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  }

  /* ===========================================================
     5. DOM ELEMENT CACHE
     =========================================================== */
  const els = {
    btnPrev:       document.getElementById('btn-prev'),
    btnNext:       document.getElementById('btn-next'),
    btnToday:      document.getElementById('btn-today'),
    btnAddDesktop: document.getElementById('btn-add-desktop'),
    monthLabel:    document.getElementById('month-label'),
    calGrid:       document.getElementById('cal-grid'),
    btnAddFab:     document.getElementById('btn-add-fab'),

    modalOverlay:  document.getElementById('modal-overlay'),
    modalTitle:    document.getElementById('modal-title'),
    eventForm:     document.getElementById('event-form'),

    inputTitle:    document.getElementById('input-title'),
    inputDate:     document.getElementById('input-date'),
    inputStart:    document.getElementById('input-start'),
    inputEnd:      document.getElementById('input-end'),
    inputDesc:     document.getElementById('input-desc'),
    inputColor:    document.getElementById('input-color'),

    errorTitle:    document.getElementById('error-title'),
    errorDate:     document.getElementById('error-date'),
    errorTime:     document.getElementById('error-time'),
    descCount:     document.getElementById('desc-count'),

    btnModalClose: document.getElementById('btn-modal-close'),
    btnCancel:     document.getElementById('btn-cancel'),
    btnSave:       document.getElementById('btn-save'),
    btnDelete:     document.getElementById('btn-delete'),
  };

  /* ===========================================================
     6. RENDER ENGINE
     =========================================================== */

  /** Main render: update the month label and rebuild the 42-cell grid. */
  function renderCalendar() {
    const { currentYear, currentMonth } = state;

    // Update month label
    els.monthLabel.textContent = `${MONTHS[currentMonth]} ${currentYear}`;

    // Gather events for this month (and neighbours, for edge cells)
    const allEvents = getEvents();

    // Build 42 cells using a DocumentFragment (single reflow)
    const fragment = document.createDocumentFragment();

    const firstDay   = firstDayOfMonth(currentYear, currentMonth);
    const daysThis   = daysInMonth(currentYear, currentMonth);

    // How many cells from the previous month to show
    const prevMonth  = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear   = currentMonth === 0 ? currentYear - 1 : currentYear;
    const daysPrev   = daysInMonth(prevYear, prevMonth);

    for (let cellIndex = 0; cellIndex < 42; cellIndex++) {
      let year, month, day, isCurrentMonth;

      if (cellIndex < firstDay) {
        // Cells from previous month
        day   = daysPrev - firstDay + cellIndex + 1;
        month = prevMonth;
        year  = prevYear;
        isCurrentMonth = false;
      } else if (cellIndex < firstDay + daysThis) {
        // Cells in current month
        day   = cellIndex - firstDay + 1;
        month = currentMonth;
        year  = currentYear;
        isCurrentMonth = true;
      } else {
        // Cells from next month
        day   = cellIndex - firstDay - daysThis + 1;
        month = currentMonth === 11 ? 0 : currentMonth + 1;
        year  = currentMonth === 11 ? currentYear + 1 : currentYear;
        isCurrentMonth = false;
      }

      const dateStr  = buildDateString(year, month, day);
      const isToday  = isSameDay(dateStr, todayString());
      const isWeekend = (cellIndex % 7 === 0) || (cellIndex % 7 === 6);

      // Events for this cell
      const cellEvents = allEvents.filter(e => e.date === dateStr);

      const cell = createDayCell(day, dateStr, isCurrentMonth, isToday, isWeekend, cellEvents);
      fragment.appendChild(cell);
    }

    // Clear and repopulate grid
    els.calGrid.innerHTML = '';
    els.calGrid.appendChild(fragment);
  }

  /**
   * Creates a single calendar day cell element.
   */
  function createDayCell(day, dateStr, isCurrentMonth, isToday, isWeekend, events) {
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('tabindex', '0');
    cell.setAttribute('aria-label', formatCellAriaLabel(dateStr, events.length));
    cell.dataset.date = dateStr;

    if (!isCurrentMonth) cell.classList.add('cal-day--other-month');
    if (isToday)         cell.classList.add('cal-day--today');
    if (isWeekend)       cell.classList.add('cal-day--weekend');

    // Day number
    const dayNum = document.createElement('span');
    dayNum.className = 'day-number';
    dayNum.textContent = day;
    dayNum.setAttribute('aria-hidden', 'true');
    cell.appendChild(dayNum);

    // Event chips (up to MAX_CHIPS)
    const visibleEvents = events.slice(0, MAX_CHIPS);
    visibleEvents.forEach(event => {
      cell.appendChild(createEventChip(event));
    });

    // "+N more" overflow label
    if (events.length > MAX_CHIPS) {
      const overflow = events.length - MAX_CHIPS;
      const label = document.createElement('span');
      label.className = 'events-overflow';
      label.textContent = `+ ${overflow} more`;
      label.setAttribute('aria-label', `${overflow} more events`);
      cell.appendChild(label);
    }

    // Click: open add-event modal (day cell handler)
    cell.addEventListener('click', handleCellClick);
    cell.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(null, dateStr);
      }
    });

    return cell;
  }

  function formatCellAriaLabel(dateStr, eventCount) {
    const d = new Date(dateStr + 'T00:00:00');
    const label = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    return eventCount > 0 ? `${label}, ${eventCount} event${eventCount > 1 ? 's' : ''}` : label;
  }

  /**
   * Creates a coloured event chip element.
   */
  function createEventChip(event) {
    const chip = document.createElement('button');
    chip.className = 'event-chip';
    chip.type = 'button';
    chip.textContent = event.title;
    chip.style.backgroundColor = event.color || '#3b82f6';
    chip.setAttribute('aria-label', `Event: ${event.title}. Click to edit.`);
    chip.dataset.eventId = event.id;

    chip.addEventListener('click', function (e) {
      e.stopPropagation(); // prevent cell click from firing
      openModal(event.id);
    });

    chip.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openModal(event.id);
      }
    });

    return chip;
  }

  /* ===========================================================
     7. MODAL CONTROLLER
     =========================================================== */

  /**
   * Opens the modal.
   * @param {string|null} eventId - null for add mode, id string for edit mode.
   * @param {string} [prefillDate] - YYYY-MM-DD to pre-populate the date field.
   */
  function openModal(eventId, prefillDate) {
    state.editingId = eventId || null;
    clearForm();
    clearErrors();
    resetDeleteButton();

    if (eventId) {
      // EDIT MODE
      const events = getEvents();
      const event  = events.find(e => e.id === eventId);
      if (!event) return; // guard against stale reference
      els.modalTitle.textContent = 'Edit Event';
      populateForm(event);
      els.btnDelete.classList.remove('hidden');
    } else {
      // ADD MODE
      els.modalTitle.textContent = 'Add Event';
      if (prefillDate) els.inputDate.value = prefillDate;
      els.btnDelete.classList.add('hidden');
    }

    els.modalOverlay.classList.remove('hidden');
    els.modalOverlay.setAttribute('aria-hidden', 'false');

    // Focus the title field after a brief paint delay
    requestAnimationFrame(function () {
      els.inputTitle.focus();
    });
  }

  function closeModal() {
    els.modalOverlay.classList.add('hidden');
    els.modalOverlay.setAttribute('aria-hidden', 'true');
    state.editingId = null;
    resetDeleteButton();
  }

  function clearForm() {
    els.inputTitle.value = '';
    els.inputDate.value  = '';
    els.inputStart.value = '';
    els.inputEnd.value   = '';
    els.inputDesc.value  = '';
    els.inputColor.value = '#3b82f6';
    updateCharCount();
    clearInputErrors();
  }

  function populateForm(event) {
    els.inputTitle.value = event.title       || '';
    els.inputDate.value  = event.date        || '';
    els.inputStart.value = event.startTime   || '';
    els.inputEnd.value   = event.endTime     || '';
    els.inputDesc.value  = event.description || '';
    els.inputColor.value = event.color       || '#3b82f6';
    updateCharCount();
  }

  /* ===========================================================
     8. FORM VALIDATION
     =========================================================== */

  /** Returns true if form is valid, false otherwise. Also renders errors. */
  function validateForm() {
    clearErrors();
    let valid = true;

    const title = els.inputTitle.value.trim();
    if (!title) {
      renderError(els.errorTitle, els.inputTitle, 'Title is required.');
      valid = false;
    } else if (title.length > 100) {
      renderError(els.errorTitle, els.inputTitle, 'Title must be 100 characters or fewer.');
      valid = false;
    }

    const date = els.inputDate.value;
    if (!date) {
      renderError(els.errorDate, els.inputDate, 'Date is required.');
      valid = false;
    }

    const start = els.inputStart.value;
    const end   = els.inputEnd.value;
    if (start && end && end <= start) {
      renderError(els.errorTime, null, 'End time must be after start time.');
      valid = false;
    }

    return valid;
  }

  function renderError(errorEl, inputEl, message) {
    errorEl.textContent = message;
    if (inputEl) inputEl.classList.add('field-input--error');
  }

  function clearErrors() {
    els.errorTitle.textContent = '';
    els.errorDate.textContent  = '';
    els.errorTime.textContent  = '';
    clearInputErrors();
  }

  function clearInputErrors() {
    [els.inputTitle, els.inputDate, els.inputStart, els.inputEnd].forEach(function (el) {
      el.classList.remove('field-input--error');
    });
  }

  /* ===========================================================
     9. EVENT HANDLERS
     =========================================================== */

  // Navigation
  els.btnPrev.addEventListener('click', function () {
    state.currentMonth--;
    if (state.currentMonth < 0) {
      state.currentMonth = 11;
      state.currentYear--;
    }
    renderCalendar();
  });

  els.btnNext.addEventListener('click', function () {
    state.currentMonth++;
    if (state.currentMonth > 11) {
      state.currentMonth = 0;
      state.currentYear++;
    }
    renderCalendar();
  });

  els.btnToday.addEventListener('click', function () {
    const now = new Date();
    state.currentYear  = now.getFullYear();
    state.currentMonth = now.getMonth();
    renderCalendar();
  });

  // Open modal: desktop "Add Event" button
  els.btnAddDesktop.addEventListener('click', function () {
    openModal(null, todayString());
  });

  // Open modal: FAB
  els.btnAddFab.addEventListener('click', function () {
    openModal(null, todayString());
  });

  // Close modal
  els.btnModalClose.addEventListener('click', closeModal);
  els.btnCancel.addEventListener('click', closeModal);

  // Close on backdrop click (but not card interior)
  els.modalOverlay.addEventListener('click', function (e) {
    if (e.target === els.modalOverlay) closeModal();
  });

  // Escape key closes modal
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !els.modalOverlay.classList.contains('hidden')) {
      closeModal();
    }
  });

  // Cell click handler (opens add-event modal)
  function handleCellClick(e) {
    // Don't open if the click originated from a chip
    if (e.target.closest('.event-chip')) return;
    const dateStr = e.currentTarget.dataset.date;
    openModal(null, dateStr);
  }

  // Description character counter
  els.inputDesc.addEventListener('input', updateCharCount);

  function updateCharCount() {
    const len = els.inputDesc.value.length;
    els.descCount.textContent = len > 0 ? `${len}/500` : '';
  }

  // Form submit — create or update event
  els.eventForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) return;

    const events = getEvents();

    const eventData = {
      title:       els.inputTitle.value.trim(),
      date:        els.inputDate.value,
      startTime:   els.inputStart.value || '',
      endTime:     els.inputEnd.value   || '',
      description: els.inputDesc.value.trim(),
      color:       els.inputColor.value || '#3b82f6',
    };

    if (state.editingId) {
      // UPDATE existing event
      const idx = events.findIndex(e => e.id === state.editingId);
      if (idx !== -1) {
        events[idx] = Object.assign({}, events[idx], eventData);
      }
    } else {
      // CREATE new event
      eventData.id = generateId();
      events.push(eventData);
    }

    saveEvents(events);
    closeModal();
    renderCalendar();
  });

  // Delete button — two-tap confirmation
  els.btnDelete.addEventListener('click', function () {
    if (!deleteConfirming) {
      // First tap
      deleteConfirming = true;
      els.btnDelete.textContent = 'Confirm delete?';
      els.btnDelete.classList.add('btn-danger--confirming');

      // Auto-reset after 3 seconds of inactivity
      clearTimeout(deleteResetTimer);
      deleteResetTimer = setTimeout(resetDeleteButton, 3000);
    } else {
      // Second tap — execute delete
      clearTimeout(deleteResetTimer);
      const events  = getEvents();
      const updated = events.filter(e => e.id !== state.editingId);
      saveEvents(updated);
      closeModal();
      renderCalendar();
    }
  });

  // Reset delete button if user clicks elsewhere inside modal
  els.eventForm.addEventListener('click', function (e) {
    if (e.target !== els.btnDelete && deleteConfirming) {
      resetDeleteButton();
    }
  });

  function resetDeleteButton() {
    deleteConfirming = false;
    clearTimeout(deleteResetTimer);
    els.btnDelete.textContent = 'Delete';
    els.btnDelete.classList.remove('btn-danger--confirming');
  }

  /* ===========================================================
     10. INIT
     =========================================================== */
  renderCalendar();

})();
