/* ================================================
   IPL AUCTION WARS — js/config.js
   Central configuration file for all game settings.
   Modify these values to change auction rules.
   ================================================ */

'use strict';

const CONFIG = Object.freeze({

  /* ── General ──────────────────────────────────── */
  GAME_NAME:    'IPL Auction Wars',
  VERSION:      '1.0.0',
  SEASON:       '2026',

  /* ── Auction Purse ────────────────────────────── */
  // Starting purse for each team (in Crore INR)
  AUCTION_PURSE: 120,

  /* ── Squad Size Rules ─────────────────────────── */
  MIN_SQUAD_SIZE: 15,   // minimum players a team must buy
  MAX_SQUAD_SIZE: 25,   // maximum players a team may buy
  OVERSEAS_LIMIT: 8,    // max overseas players per team
  MIN_OVERSEAS:   4,    // minimum overseas players required

  /* ── Role minimums per squad ──────────────────── */
  MIN_BATSMEN:       3,
  MIN_BOWLERS:       3,
  MIN_ALL_ROUNDERS:  1,
  MIN_WICKET_KEEPERS: 1,

  /* ── Timer ────────────────────────────────────── */
  BID_TIMER_DEFAULT:     20,  // seconds per bid
  BID_TIMER_ACCELERATED: 12,  // seconds in accelerated auction
  GOING_ONCE_DELAY:      5,   // seconds before "going once"
  GOING_TWICE_DELAY:     3,   // seconds before "going twice"
  HAMMER_DELAY:          2,   // seconds before SOLD display
  NEXT_PLAYER_DELAY:     2000, // ms before next player loads

  /* ── Bid Increments (Crore) ───────────────────── */
  BID_INCREMENTS: [0.25, 0.50, 1.00],

  /* ── Player Base Price tiers (Crore) ─────────── */
  BASE_PRICES: {
    MARQUEE:    2.00,
    SENIOR:     1.00,
    MID:        0.50,
    YOUNG:      0.25,
    UNCAPPED:   0.20,
  },

  /* ── AI Settings ──────────────────────────────── */
  AI_THINK_TIME_MIN: 600,   // ms min before AI bids
  AI_THINK_TIME_MAX: 2200,  // ms max before AI bids
  AI_MAX_OVERPAY:    1.6,   // AI will bid up to 1.6x "value" of player
  AI_BUDGET_RESERVE: 0.15,  // AI keeps 15% of purse in reserve

  /* ── Player pool ──────────────────────────────── */
  TOTAL_PLAYERS:       120,
  MARQUEE_PLAYERS:     10,
  INTERNATIONAL_PLAYERS: 40,
  DOMESTIC_PLAYERS:    50,
  YOUNG_PLAYERS:       20,

  /* ── Auction Sets ─────────────────────────────── */
  AUCTION_SETS: [
    { id: 'marquee',     label: 'Marquee Set',          emoji: '⭐' },
    { id: 'batsmen',     label: 'Batsmen Set',           emoji: '🏏' },
    { id: 'bowlers',     label: 'Bowlers Set',           emoji: '🎯' },
    { id: 'allrounders', label: 'All-Rounders Set',      emoji: '🌟' },
    { id: 'keepers',     label: 'Wicket Keepers Set',    emoji: '🧤' },
    { id: 'emerging',    label: 'Emerging Players Set',  emoji: '🚀' },
    { id: 'accelerated', label: 'Accelerated Auction',   emoji: '⚡' },
  ],

  /* ── Firebase ─────────────────────────────────── */
FIREBASE: {
    apiKey: "AIzaSyAbsFtdNMJSt5X-NnO-k06iDOurG4z0fD8",
    authDomain: "ipl-auction-wars.firebaseapp.com",
    projectId: "ipl-auction-wars",
    storageBucket: "ipl-auction-wars.firebasestorage.app",
    messagingSenderId: "1034016463092",
    appId: "1:1034016463092:web:4449f0ec67d777909226a1"
},

  FIREBASE_ROOM_COLLECTION: 'auction_rooms',
  FIREBASE_MAX_PLAYERS: 10,  // max human players in a room
  ROOM_CODE_LENGTH: 6,
  ROOM_EXPIRY_HOURS: 6,

  /* ── Local Storage keys ───────────────────────── */
  STORAGE_SAVE_KEY:      'ipl_aw_save',
  STORAGE_SETTINGS_KEY:  'ipl_aw_settings',
  STORAGE_HISTORY_KEY:   'ipl_aw_history',

  /* ── UI ───────────────────────────────────────── */
  COMMENTARY_MAX_LINES:  50,  // lines kept in commentary panel
  BID_HISTORY_MAX:       20,  // entries kept in bid history panel

  /* ── Difficulty multipliers ────────────────────── */
  DIFFICULTY: {
    easy:   { aggression: 0.65, budget: 0.80 },
    medium: { aggression: 1.00, budget: 1.00 },
    hard:   { aggression: 1.30, budget: 1.15 },
  },

  /* ── Player form labels ────────────────────────── */
  FORM_LABELS: ['Poor', 'Below Average', 'Average', 'Good', 'Excellent', 'Outstanding'],

  /* ── Role display names ────────────────────────── */
  ROLE_DISPLAY: {
    BAT:   'Batsman',
    BOWL:  'Bowler',
    ALL:   'All-Rounder',
    WK:    'Wicket Keeper',
  },

  /* ── Award definitions for results screen ─────── */
  AWARDS: [
    { id: 'best_squad',   icon: '🏆', label: 'Best Squad',         fn: 'getBestSquad' },
    { id: 'highest_rated',icon: '⭐', label: 'Highest Rated Squad', fn: 'getHighestRated' },
    { id: 'smart_buyer',  icon: '💰', label: 'Smartest Buyer',      fn: 'getSmartestBuyer' },
    { id: 'big_signing',  icon: '🔥', label: 'Biggest Signing',     fn: 'getBiggestSigning' },
    { id: 'best_value',   icon: '📈', label: 'Best Value Purchase', fn: 'getBestValue' },
    { id: 'balanced',     icon: '🎯', label: 'Most Balanced Squad', fn: 'getMostBalanced' },
  ],

});

/* ── Runtime settings (overridable from settings screen) ── */
let RUNTIME_CONFIG = {
  auctionPurse:  CONFIG.AUCTION_PURSE,
  maxSquadSize:  CONFIG.MAX_SQUAD_SIZE,
  timerDuration: CONFIG.BID_TIMER_DEFAULT,
  difficulty:    'medium',
};

/**
 * Update runtime config (called from settings.js or SP setup screen).
 * @param {object} overrides - key/value pairs to override
 */
function updateRuntimeConfig(overrides = {}) {
  RUNTIME_CONFIG = { ...RUNTIME_CONFIG, ...overrides };
  try {
    localStorage.setItem(CONFIG.STORAGE_SETTINGS_KEY, JSON.stringify(RUNTIME_CONFIG));
  } catch (e) { /* ignore storage errors */ }
}

/**
 * Load persisted settings from localStorage.
 */
function loadRuntimeConfig() {
  try {
    const saved = localStorage.getItem(CONFIG.STORAGE_SETTINGS_KEY);
    if (saved) {
      RUNTIME_CONFIG = { ...RUNTIME_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) { /* use defaults */ }
}

// Load on startup
loadRuntimeConfig();