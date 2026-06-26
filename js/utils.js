/* ================================================
   IPL AUCTION WARS — js/utils.js
   Shared utility functions used across all modules.
   ================================================ */

'use strict';

/* ── Array Helpers ──────────────────────────────── */

/**
 * Fisher-Yates shuffle — mutates the array in place.
 * @param {Array} arr
 * @returns {Array}
 */
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Pick a random element from an array.
 */
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Clamp a number between min and max.
 */
function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/* ── Number Formatting ──────────────────────────── */

/**
 * Format a Crore value to display string: "₹8.50 Cr"
 */
function formatCrore(val) {
  return `₹${(+val).toFixed(2)} Cr`;
}

/**
 * Round a bid amount to 2 decimal places to avoid float drift.
 */
function roundBid(val) {
  return Math.round(val * 100) / 100;
}

/* ── DOM Helpers ────────────────────────────────── */

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'info'|'success'|'error'|'gold'} type
 * @param {number} duration ms
 */
function showToast(message, type = 'info', duration = 2800) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 320);
  }, duration);
}

/**
 * Show / hide the hammer animation overlay.
 * @param {string} text  e.g. "SOLD!" or "UNSOLD"
 * @param {number} duration ms to stay visible
 */
function showHammer(text = 'SOLD!', duration = 1600) {
  const overlay   = document.getElementById('hammer-overlay');
  const textEl    = document.getElementById('hammer-text');
  if (!overlay) return;

  textEl.textContent = text;
  overlay.classList.add('active');

  setTimeout(() => overlay.classList.remove('active'), duration);
}

/**
 * Switch the active screen.
 * @param {string} screenId  id attribute of target screen div
 */
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.toggle('active', s.id === screenId);
  });
}

/**
 * Safely set textContent on an element by id.
 */
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/**
 * Safely set innerHTML on an element by id.
 */
function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

/* ── Random Code Generator ──────────────────────── */

/**
 * Generate an alphanumeric room code.
 * @param {number} length
 * @returns {string}
 */
function generateRoomCode(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/* ── Time Helpers ───────────────────────────────── */

/**
 * Sleep for ms milliseconds (returns a Promise).
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* ── Deep Clone ─────────────────────────────────── */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}