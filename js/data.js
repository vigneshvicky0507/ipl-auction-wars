/* ================================================
   IPL AUCTION WARS — js/data.js
   Central data-access layer.

   This module runs AFTER config.js, teams.js, and
   players.js have been parsed.  It builds fast-lookup
   indexes, derived maps, and validation helpers that
   every other module (auction.js, aiTeams.js,
   dashboard.js, results.js, app.js) can call without
   directly iterating the raw arrays.

   Load order in index.html:
     config.js → utils.js → data.js → teams.js
     → players.js → firebase.js → storage.js
     → aiTeams.js → auction.js → lobby.js
     → dashboard.js → results.js → app.js
   ================================================ */

'use strict';

/* ════════════════════════════════════════════════
   SECTION 1 — LOOKUP INDEXES
   Built once at startup from PLAYER_DATABASE and
   IPL_TEAMS so every lookup is O(1).
════════════════════════════════════════════════ */

/**
 * Map:  playerId  →  player object
 * Populated by _buildPlayerIndex() below.
 * @type {Map<string, object>}
 */
const PLAYER_INDEX = new Map();

/**
 * Map:  auctionSetId  →  player[] (ordered, unshuffled)
 * Populated by _buildSetIndex().
 * @type {Map<string, object[]>}
 */
const SET_INDEX = new Map();

/**
 * Map:  teamId  →  team definition object
 * Mirror of IPL_TEAMS keyed for O(1) access.
 * @type {Map<string, object>}
 */
const TEAM_INDEX = new Map();

/**
 * Map:  role ('BAT'|'BOWL'|'ALL'|'WK')  →  player[]
 * @type {Map<string, object[]>}
 */
const ROLE_INDEX = new Map(['BAT', 'BOWL', 'ALL', 'WK'].map(r => [r, []]));

/**
 * Map:  country  →  player[]
 * @type {Map<string, object[]>}
 */
const COUNTRY_INDEX = new Map();

/**
 * Map:  playerType ('MARQUEE'|'INTERNATIONAL'|…)  →  player[]
 * @type {Map<string, object[]>}
 */
const TYPE_INDEX = new Map();

/* ── Build all indexes ──────────────────────────── */
function _buildPlayerIndex() {
  PLAYER_DATABASE.forEach(player => {
    PLAYER_INDEX.set(player.id, player);

    // Role index
    if (!ROLE_INDEX.has(player.role)) ROLE_INDEX.set(player.role, []);
    ROLE_INDEX.get(player.role).push(player);

    // Country index
    if (!COUNTRY_INDEX.has(player.country)) COUNTRY_INDEX.set(player.country, []);
    COUNTRY_INDEX.get(player.country).push(player);

    // Type index
    if (!TYPE_INDEX.has(player.type)) TYPE_INDEX.set(player.type, []);
    TYPE_INDEX.get(player.type).push(player);
  });
}

function _buildSetIndex() {
  CONFIG.AUCTION_SETS.forEach(setDef => {
    // 'accelerated' set is populated at runtime — start empty
    if (setDef.id === 'accelerated') {
      SET_INDEX.set(setDef.id, []);
      return;
    }
    const players = PLAYER_DATABASE.filter(p => p.set === setDef.id);
    SET_INDEX.set(setDef.id, players);
  });
}

function _buildTeamIndex() {
  IPL_TEAMS.forEach(team => TEAM_INDEX.set(team.id, team));
}

/**
 * Whether the indexes have been built yet.
 * Indexes are built lazily on first access so that
 * data.js can load BEFORE teams.js and players.js
 * without causing "X is not defined" errors.
 */
let _indexesReady = false;

/**
 * Ensure all indexes are built. Called at the top of
 * every public query function. Safe to call many times.
 */
function _ensureIndexes() {
  if (_indexesReady) return;

  // Guard: if either source array isn't available yet, bail silently.
  // (This path should never be hit in normal usage because all callers
  //  run after DOMContentLoaded, by which point every script has loaded.)
  if (typeof PLAYER_DATABASE === 'undefined' || typeof IPL_TEAMS === 'undefined') return;

  _buildPlayerIndex();
  _buildSetIndex();
  _buildTeamIndex();
  _indexesReady = true;
}

/* ════════════════════════════════════════════════
   SECTION 2 — PLAYER QUERY HELPERS
   Clean API used by auction.js, aiTeams.js, etc.
════════════════════════════════════════════════ */

/**
 * Retrieve a single player by id.
 * Returns null (not undefined) when missing so callers
 * can safely write:  if (!getPlayerById(id)) return;
 *
 * @param {string} id
 * @returns {object|null}
 */
function getPlayerById(id) {
  _ensureIndexes();
  return PLAYER_INDEX.get(id) || null;
}

/**
 * Retrieve all players in a named auction set.
 * Returns a shallow copy so callers may sort / shuffle freely.
 *
 * @param {string} setId  e.g. 'marquee', 'batsmen'
 * @returns {object[]}
 */
function getPlayersBySet(setId) {
  _ensureIndexes();
  const players = SET_INDEX.get(setId);
  return players ? [...players] : [];
}

/**
 * Retrieve all players matching a role.
 *
 * @param {'BAT'|'BOWL'|'ALL'|'WK'} role
 * @returns {object[]}
 */
function getPlayersByRole(role) {
  _ensureIndexes();
  return [...(ROLE_INDEX.get(role) || [])];
}

/**
 * Retrieve all overseas (non-India) players.
 * @returns {object[]}
 */
function getOverseasPlayers() {
  _ensureIndexes();
  return PLAYER_DATABASE.filter(p => p.country !== 'India');
}

/**
 * Retrieve all domestic (India) players.
 * @returns {object[]}
 */
function getDomesticPlayers() {
  _ensureIndexes();
  return [...(COUNTRY_INDEX.get('India') || [])];
}

/**
 * Retrieve players by type.
 * @param {'MARQUEE'|'INTERNATIONAL'|'DOMESTIC'|'YOUNG'|'UNCAPPED'} type
 * @returns {object[]}
 */
function getPlayersByType(type) {
  _ensureIndexes();
  return [...(TYPE_INDEX.get(type) || [])];
}

/**
 * Search players by partial name (case-insensitive).
 * Used by any future search / filter UI.
 *
 * @param {string} query
 * @returns {object[]}
 */
function searchPlayers(query) {
  _ensureIndexes();
  const q = query.toLowerCase().trim();
  if (!q) return [...PLAYER_DATABASE];
  return PLAYER_DATABASE.filter(p => p.name.toLowerCase().includes(q));
}

/* ════════════════════════════════════════════════
   SECTION 3 — AUCTION PLAYER LIST BUILDER
   Constructs the ordered, shuffled list used by
   AuctionEngine.startSinglePlayer().
════════════════════════════════════════════════ */

/**
 * Build the full ordered auction player list.
 *
 * Strategy:
 *   • Sets appear in the order defined in CONFIG.AUCTION_SETS
 *     (marquee → batsmen → bowlers → allrounders → keepers → emerging).
 *   • 'accelerated' is excluded — it is populated at runtime with
 *     unsold players from the main auction.
 *   • Players within each set are shuffled for variety each game.
 *
 * @returns {object[]}  Array of player objects in auction order
 */
function buildAuctionPlayerList() {
  _ensureIndexes();
  const mainSets = CONFIG.AUCTION_SETS
    .map(s => s.id)
    .filter(id => id !== 'accelerated');

  const ordered = [];

  mainSets.forEach(setId => {
    const players = getPlayersBySet(setId);  // already a copy
    shuffleArray(players);
    ordered.push(...players);
  });

  return ordered;
}

/* ════════════════════════════════════════════════
   SECTION 4 — TEAM QUERY HELPERS
════════════════════════════════════════════════ */

/**
 * Retrieve a team definition object by id.
 * Replaces the same function in teams.js so both
 * modules can coexist (teams.js re-exports it too,
 * but this index-backed version is O(1)).
 *
 * @param {string} id  e.g. 'csk'
 * @returns {object|null}
 */
function getTeamById(id) {
  _ensureIndexes();
  return TEAM_INDEX.get(id) || null;
}

/**
 * Return all team ids in definition order.
 * @returns {string[]}
 */
function getAllTeamIds() {
  _ensureIndexes();
  return IPL_TEAMS.map(t => t.id);
}

/* ════════════════════════════════════════════════
   SECTION 5 — VALIDATION HELPERS
   Called by auction.js / teams.js before applying bids.
════════════════════════════════════════════════ */

/**
 * Check whether a team may bid on the current player,
 * accounting for purse, squad size, and overseas limits.
 *
 * @param {object} teamState  runtime team state object
 * @param {number} bidAmount  proposed bid amount (Crore)
 * @param {object} player     player being auctioned
 * @returns {boolean}
 */
function canTeamBid(teamState, bidAmount, player) {
  // Purse check
  if (teamState.remainingPurse < bidAmount) return false;

  // Squad ceiling
  const maxSquad = RUNTIME_CONFIG.maxSquadSize || CONFIG.MAX_SQUAD_SIZE;
  if (teamState.squad.length >= maxSquad) return false;

  // Overseas slot check
  if (player.country !== 'India') {
    const currentOverseas = teamState.squad.filter(p => p.country !== 'India').length;
    if (currentOverseas >= CONFIG.OVERSEAS_LIMIT) return false;
  }

  return true;
}

/**
 * Check whether a team's squad satisfies the minimum
 * composition rules (used on results screen warnings).
 *
 * @param {object} teamState
 * @returns {{ valid: boolean, issues: string[] }}
 */
function validateSquadComposition(teamState) {
  const squad  = teamState.squad;
  const issues = [];

  const count = role => squad.filter(p => p.role === role).length;

  if (squad.length < CONFIG.MIN_SQUAD_SIZE)
    issues.push(`Only ${squad.length} players — minimum is ${CONFIG.MIN_SQUAD_SIZE}.`);

  if (count('BAT') < CONFIG.MIN_BATSMEN)
    issues.push(`Only ${count('BAT')} batsmen — need at least ${CONFIG.MIN_BATSMEN}.`);

  if (count('BOWL') < CONFIG.MIN_BOWLERS)
    issues.push(`Only ${count('BOWL')} bowlers — need at least ${CONFIG.MIN_BOWLERS}.`);

  if (count('ALL') < CONFIG.MIN_ALL_ROUNDERS)
    issues.push(`No all-rounders — need at least ${CONFIG.MIN_ALL_ROUNDERS}.`);

  if (count('WK') < CONFIG.MIN_WICKET_KEEPERS)
    issues.push(`No wicket keeper — need at least ${CONFIG.MIN_WICKET_KEEPERS}.`);

  return { valid: issues.length === 0, issues };
}

/* ════════════════════════════════════════════════
   SECTION 6 — SQUAD STATISTICS
   Centralised stat computation consumed by
   dashboard.js, results.js, and aiTeams.js.
════════════════════════════════════════════════ */

/**
 * Compute summary statistics for a team's squad.
 *
 * @param {object} teamState  runtime team state
 * @returns {{
 *   count: number,
 *   avgRating: number,
 *   totalSpent: number,
 *   batsmen: number,
 *   bowlers: number,
 *   allRounders: number,
 *   keepers: number,
 *   overseas: number,
 *   domestic: number,
 *   highestPaid: object|null,
 *   lowestPaid: object|null,
 * }}
 */
function getSquadStats(teamState) {
  const squad = teamState.squad || [];

  if (!squad.length) {
    return {
      count: 0, avgRating: 0, totalSpent: teamState.totalSpent || 0,
      batsmen: 0, bowlers: 0, allRounders: 0, keepers: 0,
      overseas: 0, domestic: 0,
      highestPaid: null, lowestPaid: null,
    };
  }

  const batsmen     = squad.filter(p => p.role === 'BAT').length;
  const bowlers     = squad.filter(p => p.role === 'BOWL').length;
  const allRounders = squad.filter(p => p.role === 'ALL').length;
  const keepers     = squad.filter(p => p.role === 'WK').length;
  const overseas    = squad.filter(p => p.country !== 'India').length;
  const domestic    = squad.filter(p => p.country === 'India').length;
  const avgRating   = Math.round(squad.reduce((s, p) => s + p.rating, 0) / squad.length);

  // Highest / lowest paid players (by soldPrice)
  const withPrice   = squad.filter(p => typeof p.soldPrice === 'number');
  const highestPaid = withPrice.length
    ? withPrice.reduce((a, b) => (b.soldPrice > a.soldPrice ? b : a))
    : null;
  const lowestPaid  = withPrice.length
    ? withPrice.reduce((a, b) => (b.soldPrice < a.soldPrice ? b : a))
    : null;

  return {
    count:       squad.length,
    avgRating,
    totalSpent:  teamState.totalSpent || 0,
    batsmen,
    bowlers,
    allRounders,
    keepers,
    overseas,
    domestic,
    highestPaid,
    lowestPaid,
  };
}

/* ════════════════════════════════════════════════
   SECTION 7 — AUCTION SET METADATA
════════════════════════════════════════════════ */

/**
 * Return the set definition object for a given set id.
 * @param {string} setId
 * @returns {object|null}
 */
function getSetDefinition(setId) {
  return CONFIG.AUCTION_SETS.find(s => s.id === setId) || null;
}

/**
 * Return the player count for each set (useful for
 * progress indicators and the accelerated auction banner).
 * @returns {object}  { marquee: 10, batsmen: 25, … }
 */
function getSetPlayerCounts() {
  _ensureIndexes();
  const counts = {};
  SET_INDEX.forEach((players, setId) => {
    counts[setId] = players.length;
  });
  return counts;
}

/* ════════════════════════════════════════════════
   SECTION 8 — GLOBAL DATA SUMMARY
   Handy single object used by the loading screen
   and any debug / info panels.
════════════════════════════════════════════════ */

/**
 * Return a read-only summary of the entire data layer.
 * Useful for console inspection during development.
 */
function getDataSummary() {
  _ensureIndexes();
  return Object.freeze({
    totalPlayers:      PLAYER_DATABASE.length,
    totalTeams:        IPL_TEAMS.length,
    auctionSets:       CONFIG.AUCTION_SETS.map(s => s.id),
    setPlayerCounts:   getSetPlayerCounts(),
    roles: {
      batsmen:     (ROLE_INDEX.get('BAT')  || []).length,
      bowlers:     (ROLE_INDEX.get('BOWL') || []).length,
      allRounders: (ROLE_INDEX.get('ALL')  || []).length,
      keepers:     (ROLE_INDEX.get('WK')   || []).length,
    },
    types: {
      marquee:       (TYPE_INDEX.get('MARQUEE')       || []).length,
      international: (TYPE_INDEX.get('INTERNATIONAL') || []).length,
      domestic:      (TYPE_INDEX.get('DOMESTIC')      || []).length,
      young:         (TYPE_INDEX.get('YOUNG')         || []).length,
      uncapped:      (TYPE_INDEX.get('UNCAPPED')      || []).length,
    },
    overseas: getOverseasPlayers().length,
    domestic: getDomesticPlayers().length,
  });
}

// Log summary after full page load (once all scripts are parsed)
// so PLAYER_DATABASE and IPL_TEAMS are guaranteed to exist.
window.addEventListener('DOMContentLoaded', () => {
  if (typeof console !== 'undefined') {
    console.info('[Data] IPL Auction Wars data layer ready.', getDataSummary());
  }
});