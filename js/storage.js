/* ================================================
   IPL AUCTION WARS — js/storage.js
   Local Storage save / load / clear utilities.
   Used for single-player auto-save / continue.
   ================================================ */

'use strict';

const Storage = (() => {

  /* ── Save ───────────────────────────────────────── */

  /**
   * Auto-save the current auction state to localStorage.
   * Called after every player sold/unsold so the player
   * can refresh and continue.
   *
   * @param {object} auctionState - the full AuctionEngine state snapshot
   */
  function saveGame(auctionState) {
    try {
      const payload = {
        version:   CONFIG.VERSION,
        savedAt:   Date.now(),
        state:     auctionState,
      };
      localStorage.setItem(
        CONFIG.STORAGE_SAVE_KEY,
        JSON.stringify(payload)
      );
    } catch (err) {
      console.warn('[Storage] saveGame failed:', err.message);
    }
  }

  /* ── Load ───────────────────────────────────────── */

  /**
   * Load a previously saved game from localStorage.
   * Returns null if nothing is saved or the save is stale / corrupt.
   *
   * @returns {object|null}
   */
  function loadGame() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_SAVE_KEY);
      if (!raw) return null;

      const payload = JSON.parse(raw);

      // Version mismatch — discard old saves
      if (payload.version !== CONFIG.VERSION) {
        clearSave();
        return null;
      }

      return payload.state;
    } catch (err) {
      console.warn('[Storage] loadGame failed:', err.message);
      return null;
    }
  }

  /* ── Clear ──────────────────────────────────────── */

  /**
   * Delete the saved game from localStorage.
   */
  function clearSave() {
    try {
      localStorage.removeItem(CONFIG.STORAGE_SAVE_KEY);
    } catch (err) { /* ignore */ }
  }

  /* ── Has Save ───────────────────────────────────── */

  /**
   * Returns true if a valid save exists.
   */
  function hasSave() {
    return loadGame() !== null;
  }

  /* ── Save Settings ──────────────────────────────── */

  /**
   * Persist UI / game settings.
   * @param {object} settings
   */
  function saveSettings(settings) {
    try {
      localStorage.setItem(
        CONFIG.STORAGE_SETTINGS_KEY,
        JSON.stringify(settings)
      );
    } catch (err) { /* ignore */ }
  }

  /**
   * Load persisted settings.
   * @returns {object}
   */
  function loadSettings() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      return {};
    }
  }

  /* ── Auction History Log ────────────────────────── */

  /**
   * Append a completed auction summary to the history log.
   * Keeps the last 10 games.
   * @param {object} summary
   */
  function appendHistory(summary) {
    try {
      const raw     = localStorage.getItem(CONFIG.STORAGE_HISTORY_KEY);
      const history = raw ? JSON.parse(raw) : [];
      history.unshift({ ...summary, playedAt: Date.now() });
      if (history.length > 10) history.length = 10;
      localStorage.setItem(CONFIG.STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch (err) { /* ignore */ }
  }

  /**
   * Load previous game history.
   * @returns {Array}
   */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      return [];
    }
  }

  /* ── Export ─────────────────────────────────────── */

  /**
   * Export the final squad JSON to the clipboard / console.
   * @param {object} teamStates
   */
  function exportSquads(teamStates) {
    const output = JSON.stringify(teamStates, null, 2);
    try {
      navigator.clipboard.writeText(output).then(() => {
        showToast('Squads copied to clipboard!', 'success');
      });
    } catch (err) {
      console.log('[Storage] Final Squads:\n', output);
      showToast('Squads exported to console.', 'info');
    }
  }

  /* ── Public API ─────────────────────────────────── */
  return {
    saveGame,
    loadGame,
    clearSave,
    hasSave,
    saveSettings,
    loadSettings,
    appendHistory,
    loadHistory,
    exportSquads,
  };

})();