import './style.css';
import {
  subscribe,
  getState,
  addEntry,
  deleteEntry,
  toggleSelect,
  clearSelection,
  selectAll,
  getSelectedEntries,
  deleteSelected,
  markSelectedAsPaid,
} from './state.js';

// ============================================================
// App Initialization
// ============================================================

const app = document.getElementById('app');

function init() {
  app.innerHTML = `
    ${renderHeader()}
    ${renderHero()}
    <main id="main-content">
      <div id="entry-list-container"></div>
    </main>
    ${renderFAB()}
    ${renderSelectionBar()}
    ${renderAddEntryModal()}
    ${renderInvoiceModal()}
    <div id="toast" class="toast"></div>
  `;

  bindGlobalEvents();
  subscribe(renderEntryList);
  renderEntryList(getState());
}

// ============================================================
// Components
// ============================================================

function renderHeader() {
  return `
    <header class="app-header">
      <h1>
        Power Hour
      </h1>
      <div class="header-actions">
        <button class="icon-btn" id="btn-select-all" title="Select all" aria-label="Select all">
          ☑
        </button>
      </div>
    </header>
  `;
}

function renderHero() {
  return `
    <section class="hero-section" id="hero-section">
      <div class="hero-card">
        <div class="hero-label">Unpaid Hours</div>
        <div class="hero-value" id="unpaid-hours-total">0.0</div>
        <div class="hero-unit">hours tracked</div>
      </div>
    </section>
  `;
}

function renderFAB() {
  return `
    <button class="fab" id="fab-add" title="Add entry" aria-label="Add new work entry">
      +
    </button>
  `;
}

function renderSelectionBar() {
  return `
    <div class="selection-bar" id="selection-bar">
      <span class="selection-info" id="selection-info">0 selected</span>
      <div class="selection-actions">
        <button class="btn btn-ghost" id="btn-clear-selection">Cancel</button>
        <button class="btn btn-secondary" id="btn-delete-selected">Delete</button>
        <button class="btn btn-primary" id="btn-export-invoice">Export</button>
      </div>
    </div>
  `;
}

function renderAddEntryModal() {
  const today = new Date().toISOString().split('T')[0];
  return `
    <div class="modal-overlay" id="add-entry-modal">
      <div class="modal" role="dialog" aria-label="Add work entry">
        <div class="modal-header">
          <h2>Log Work</h2>
          <button class="icon-btn" id="btn-close-add-modal" aria-label="Close">✕</button>
        </div>
        <form id="add-entry-form">
          <div class="form-group">
            <label class="form-label" for="entry-type">Type of Work</label>
            <input
              class="form-input"
              type="text"
              id="entry-type"
              name="type"
              placeholder="e.g. Design, Development, Meeting"
              required
              autocomplete="off"
              list="type-suggestions"
            />
            <datalist id="type-suggestions"></datalist>
          </div>

          <div class="form-group">
            <label class="form-label" for="entry-date">Date</label>
            <input
              class="form-input"
              type="date"
              id="entry-date"
              name="date"
              value="${today}"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Hours</label>
            <div class="hours-control">
              <div class="hours-display">
                <div class="hours-value" id="hours-display-value">1.0</div>
                <div class="hours-unit">hours</div>
              </div>
              <div class="hours-slider-wrapper">
                <input
                  type="range"
                  class="hours-slider"
                  id="hours-slider"
                  min="0.5"
                  max="12"
                  step="0.5"
                  value="1"
                  aria-label="Hours worked"
                />
                <div class="hours-tick-marks">
                  <span class="hours-tick">0.5</span>
                  <span class="hours-tick">3</span>
                  <span class="hours-tick">6</span>
                  <span class="hours-tick">9</span>
                  <span class="hours-tick">12</span>
                </div>
              </div>
              <div class="hours-input-row">
                <span class="hours-or">or type</span>
                <input
                  type="number"
                  class="hours-manual-input"
                  id="hours-manual"
                  min="0.5"
                  max="24"
                  step="0.5"
                  value="1"
                  aria-label="Type hours manually"
                />
              </div>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block" id="btn-submit-entry">
            Add Entry
          </button>
        </form>
      </div>
    </div>
  `;
}

function renderInvoiceModal() {
  return `
    <div class="modal-overlay" id="invoice-modal">
      <div class="modal" role="dialog" aria-label="Generate invoice">
        <div class="modal-header">
          <h2>Generate Invoice</h2>
          <button class="icon-btn" id="btn-close-invoice-modal" aria-label="Close">✕</button>
        </div>
        <div id="invoice-step-wage">
          <div class="form-group">
            <label class="form-label" for="hourly-wage">Hourly Wage ($)</label>
            <input
              class="form-input"
              type="number"
              id="hourly-wage"
              min="0"
              step="0.01"
              placeholder="e.g. 50.00"
              required
            />
          </div>
          <button class="btn btn-primary btn-block" id="btn-generate-invoice">
            Generate Invoice
          </button>
        </div>
        <div id="invoice-step-preview" style="display:none;">
          <pre class="invoice-preview" id="invoice-preview-content"></pre>
          <button class="btn btn-primary btn-block" id="btn-copy-invoice">
            Copy to Clipboard
          </button>
        </div>
      </div>
    </div>
  `;
}

// ============================================================
// Rendering
// ============================================================

function renderEntryList(state) {
  const container = document.getElementById('entry-list-container');
  if (!container) return;

  const { entries, selectedIds, selectionMode } = state;

  // Calculate unpaid hours for hero
  const unpaidTotal = entries
    .filter(e => !e.paid)
    .reduce((sum, e) => sum + e.hours, 0);
  
  const heroValue = document.getElementById('unpaid-hours-total');
  if (heroValue) {
    heroValue.textContent = unpaidTotal.toFixed(1);
  }

  // Update selection bar
  const selectionBar = document.getElementById('selection-bar');
  const selectionInfo = document.getElementById('selection-info');
  const fab = document.getElementById('fab-add');

  if (selectionMode) {
    selectionBar.classList.add('visible');
    selectionInfo.textContent = `${selectedIds.size} selected`;
    fab.style.display = 'none';
  } else {
    selectionBar.classList.remove('visible');
    fab.style.display = '';
  }

  updateTypeSuggestions(entries);

  if (entries.length === 0) {
    container.innerHTML = `
      <div class="entry-list-empty">
        <div class="empty-icon">📋</div>
        <p>No entries yet</p>
        <p style="margin-top:4px; font-size:0.8rem;">Tap <strong>+</strong> to log your first work session</p>
      </div>
    `;
    return;
  }

  // Sort entries: Newest date first.
  const sortedEntries = [...entries].sort((a, b) => {
    return new Date(b.date + 'T00:00:00') - new Date(a.date + 'T00:00:00');
  });

  // Group entries by date (and paid status)
  const grouped = groupByDate(sortedEntries);

  let html = '<ul class="entry-list">';
  for (const [dateLabel, items] of grouped) {
    html += `<li class="date-group-header">${dateLabel}</li>`;
    for (const entry of items) {
      const isSelected = selectedIds.has(entry.id);
      html += `
        <li class="entry-item ${isSelected ? 'selected' : ''} ${entry.paid ? 'paid' : ''}" data-id="${entry.id}">
          <div class="entry-checkbox ${isSelected ? 'checked' : ''}" data-action="toggle" data-id="${entry.id}" role="checkbox" aria-checked="${isSelected}" tabindex="0"></div>
          <div class="entry-content" data-action="${entry.paid ? '' : 'toggle'}" data-id="${entry.id}">
            <div class="entry-type">
              ${escapeHtml(entry.type)}
              ${entry.paid ? '<span class="paid-badge">Paid</span>' : ''}
            </div>
            <div class="entry-meta">
              ${formatDateShort(entry.date)}
              ${entry.paid && entry.paidDate ? ` • Paid on ${formatDateShort(entry.paidDate)}` : ''}
            </div>
          </div>
          <div class="entry-hours">${formatHours(entry.hours)}</div>
          <button class="icon-btn entry-delete" data-action="delete" data-id="${entry.id}" aria-label="Delete entry" title="Delete">🗑</button>
        </li>
      `;
    }
  }
  html += '</ul>';

  container.innerHTML = html;
}

function groupByDate(entries) {
  const groups = new Map();
  
  // Define the ordered sections
  const sections = [
    'Today',
    'Yesterday',
    'Last Week',
    'Last Month',
    'Over a month ago',
    'Paid'
  ];

  // Initialize groups to preserve order
  sections.forEach(s => groups.set(s, []));

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayStr = startOfToday.toISOString().split('T')[0];
  
  const yesterday = new Date(startOfToday);
  yesterday.setDate(startOfToday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const lastWeekLimit = new Date(startOfToday);
  lastWeekLimit.setDate(startOfToday.getDate() - 6); // 7 days including today

  const lastMonthLimit = new Date(startOfToday);
  lastMonthLimit.setDate(startOfToday.getDate() - 29); // 30 days including today

  for (const entry of entries) {
    if (entry.paid) {
      groups.get('Paid').push(entry);
      continue;
    }

    const entryDate = new Date(entry.date + 'T00:00:00');
    let label;

    if (entry.date === todayStr) {
      label = 'Today';
    } else if (entry.date === yesterdayStr) {
      label = 'Yesterday';
    } else if (entryDate >= lastWeekLimit) {
      label = 'Last Week';
    } else if (entryDate >= lastMonthLimit) {
      label = 'Last Month';
    } else {
      label = 'Over a month ago';
    }

    groups.get(label).push(entry);
  }

  // Remove empty groups
  for (const [label, items] of groups) {
    if (items.length === 0) {
      groups.delete(label);
    }
  }

  return groups;
}

// ============================================================
// Event Binding
// ============================================================

function bindGlobalEvents() {
  // FAB → open add modal
  document.getElementById('fab-add').addEventListener('click', () => {
    openModal('add-entry-modal');
    // Reset form
    document.getElementById('add-entry-form').reset();
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('entry-date').value = today;
    document.getElementById('hours-manual').value = 1;
    document.getElementById('hours-slider').value = 1;
    updateHoursDisplay(1);
    updateSliderFill(document.getElementById('hours-slider'));
  });

  // Close add modal
  document.getElementById('btn-close-add-modal').addEventListener('click', () => {
    closeModal('add-entry-modal');
  });

  // Close invoice modal
  document.getElementById('btn-close-invoice-modal').addEventListener('click', () => {
    closeModal('invoice-modal');
  });

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  // Hours slider
  const slider = document.getElementById('hours-slider');
  const manualInput = document.getElementById('hours-manual');

  slider.addEventListener('input', () => {
    const val = parseFloat(slider.value);
    manualInput.value = val;
    updateHoursDisplay(val);
    updateSliderFill(slider);
  });

  // Initialize slider fill
  updateSliderFill(slider);

  manualInput.addEventListener('input', () => {
    let val = parseFloat(manualInput.value);
    if (isNaN(val) || val < 0.5) return;
    // Round to nearest 0.5
    val = Math.round(val * 2) / 2;
    if (val <= 12) slider.value = val;
    updateHoursDisplay(val);
    updateSliderFill(slider);
  });

  manualInput.addEventListener('focus', () => {
    manualInput.select();
  });

  manualInput.addEventListener('change', () => {
    let val = parseFloat(manualInput.value);
    if (isNaN(val) || val < 0.5) {
      val = 0.5;
    }
    val = Math.round(val * 2) / 2;
    manualInput.value = val;
    if (val <= 12) slider.value = val;
    updateHoursDisplay(val);
    updateSliderFill(slider);
  });

  // Form submit
  document.getElementById('add-entry-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('entry-type').value;
    const date = document.getElementById('entry-date').value;
    const hours = parseFloat(document.getElementById('hours-manual').value) || parseFloat(slider.value);

    if (!type.trim() || !date || !hours) return;

    addEntry({ type, hours, date });
    closeModal('add-entry-modal');
    showToast('Entry added');
  });

  // Entry list click delegation
  document.getElementById('entry-list-container').addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    const id = target.dataset.id;

    if (action === 'toggle') toggleSelect(id);
    if (action === 'delete') {
      deleteEntry(id);
      showToast('Entry deleted');
    }
  });

  // Select all
  document.getElementById('btn-select-all').addEventListener('click', selectAll);

  // Clear selection
  document.getElementById('btn-clear-selection').addEventListener('click', clearSelection);

  // Delete selected
  document.getElementById('btn-delete-selected').addEventListener('click', () => {
    const count = getSelectedEntries().length;
    deleteSelected();
    showToast(`${count} ${count === 1 ? 'entry' : 'entries'} deleted`);
  });

  // Export invoice
  document.getElementById('btn-export-invoice').addEventListener('click', () => {
    openModal('invoice-modal');
    // Reset invoice modal
    document.getElementById('hourly-wage').value = '';
    document.getElementById('invoice-step-wage').style.display = '';
    document.getElementById('invoice-step-preview').style.display = 'none';
  });

  // Generate invoice
  document.getElementById('btn-generate-invoice').addEventListener('click', () => {
    const wage = parseFloat(document.getElementById('hourly-wage').value);
    if (isNaN(wage) || wage <= 0) {
      document.getElementById('hourly-wage').focus();
      return;
    }

    const selected = getSelectedEntries();
    const invoiceText = generateInvoiceText(selected, wage);

    document.getElementById('invoice-preview-content').textContent = invoiceText;
    document.getElementById('invoice-step-wage').style.display = 'none';
    document.getElementById('invoice-step-preview').style.display = '';
  });

  // Copy invoice
  document.getElementById('btn-copy-invoice').addEventListener('click', () => {
    const text = document.getElementById('invoice-preview-content').textContent;
    navigator.clipboard.writeText(text).then(() => {
      showToast('Invoice copied & marked as paid');
      markSelectedAsPaid();
      clearSelection();
      closeModal('invoice-modal');
    }).catch(() => {
      // Fallback: select text
      const el = document.getElementById('invoice-preview-content');
      const range = document.createRange();
      range.selectNodeContents(el);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      showToast('Select and copy manually');
      
      // Still mark as paid if they copy manually? 
      // User said "after exporting", so I'll mark it as paid anyway if they clicked copy.
      markSelectedAsPaid();
      clearSelection();
      closeModal('invoice-modal');
    });
  });
}

// ============================================================
// Invoice Generator
// ============================================================

function generateInvoiceText(entries, hourlyWage) {
  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0);
  const totalAmount = totalHours * hourlyWage;

  let text = '';
  text += '========================================\n';
  text += '                INVOICE                 \n';
  text += '========================================\n\n';
  text += `Date: ${formatDateLong(new Date().toISOString().split('T')[0])}\n\n`;
  text += '----------------------------------------\n';
  text += 'Work Entries:\n';
  text += '----------------------------------------\n\n';

  for (const entry of entries) {
    text += `  ${formatDateShort(entry.date)}  ${entry.type}\n`;
    text += `  ${formatHours(entry.hours)} @ $${hourlyWage.toFixed(2)}/hr = $${(entry.hours * hourlyWage).toFixed(2)}\n\n`;
  }

  text += '----------------------------------------\n';
  text += `Total Hours:   ${totalHours}\n`;
  text += `Hourly Rate:   $${hourlyWage.toFixed(2)}\n`;
  text += `Amount Due:    $${totalAmount.toFixed(2)}\n`;
  text += '========================================\n';

  return text;
}

// ============================================================
// Helpers
// ============================================================

function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

function updateHoursDisplay(val) {
  const display = document.getElementById('hours-display-value');
  if (display) display.textContent = val.toFixed(1);
}

function updateSliderFill(slider) {
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const val = parseFloat(slider.value);
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.background = `linear-gradient(to right, var(--color-accent) 0%, var(--color-accent) ${pct}%, var(--color-border) ${pct}%, var(--color-border) 100%)`;
}

function formatHours(h) {
  return `${h}h`;
}

function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateLong(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function updateTypeSuggestions(entries) {
  const datalist = document.getElementById('type-suggestions');
  if (!datalist) return;

  const types = [...new Set(entries.map(e => e.type))].sort();
  datalist.innerHTML = types
    .map(type => `<option value="${escapeHtml(type)}">`)
    .join('');
}

let toastTimeout;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

// ============================================================
// Boot
// ============================================================

init();
