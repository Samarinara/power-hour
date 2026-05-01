/**
 * State management & localStorage persistence for Power Hour.
 */

const STORAGE_KEY = 'powerhour_entries';

/**
 * @typedef {Object} WorkEntry
 * @property {string} id - Unique identifier
 * @property {string} type - Type/category of work
 * @property {number} hours - Hours worked (0.5 increments)
 * @property {string} date - ISO date string (YYYY-MM-DD)
 * @property {boolean} paid - Whether the entry has been paid
 * @property {string} [paidDate] - ISO date string when paid
 * @property {number} createdAt - Timestamp
 */

/** @type {WorkEntry[]} */
let entries = [];

/** @type {Set<string>} */
let selectedIds = new Set();

/** @type {Function[]} */
let listeners = [];

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    entries = raw ? JSON.parse(raw) : [];
    // Migration: ensure all entries have a 'paid' field
    entries = entries.map(e => ({
      ...e,
      paid: e.paid || false
    }));
  } catch {
    entries = [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function notify() {
  listeners.forEach((fn) => fn(getState()));
}

export function subscribe(fn) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export function getState() {
  return {
    entries: [...entries],
    selectedIds: new Set(selectedIds),
    selectionMode: selectedIds.size > 0,
  };
}

export function addEntry({ type, hours, date }) {
  const entry = {
    id: crypto.randomUUID(),
    type: type.trim(),
    hours: Number(hours),
    date,
    paid: false,
    createdAt: Date.now(),
  };
  entries.unshift(entry);
  saveEntries();
  notify();
  return entry;
}

export function deleteEntry(id) {
  entries = entries.filter((e) => e.id !== id);
  selectedIds.delete(id);
  saveEntries();
  notify();
}

export function toggleSelect(id) {
  if (selectedIds.has(id)) {
    selectedIds.delete(id);
  } else {
    selectedIds.add(id);
  }
  notify();
}

export function clearSelection() {
  selectedIds.clear();
  notify();
}

export function selectAll() {
  // Only select unpaid entries? Or all? 
  // User didn't specify, but usually you only want to export unpaid.
  // However, selectAll should probably select what's visible/manageable.
  entries.forEach((e) => selectedIds.add(e.id));
  notify();
}

export function getSelectedEntries() {
  return entries.filter((e) => selectedIds.has(e.id));
}

export function markSelectedAsPaid() {
  const today = new Date().toISOString().split('T')[0];
  entries = entries.map(e => {
    if (selectedIds.has(e.id)) {
      return { ...e, paid: true, paidDate: today };
    }
    return e;
  });
  saveEntries();
  notify();
}

export function deleteSelected() {
  entries = entries.filter((e) => !selectedIds.has(e.id));
  selectedIds.clear();
  saveEntries();
  notify();
}

// Initialize
loadEntries();
