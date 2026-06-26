/* ================================================
   IPL AUCTION WARS — js/app.js
   Main application controller.
   Bootstraps all modules, wires screen transitions,
   and handles all top-level UI events.
   ================================================ */

'use strict';

/* ─────────────────────────────────────────────────
   LOADING SEQUENCE
───────────────────────────────────────────────── */
(function bootLoader() {
  const bar  = document.getElementById('loading-bar');
  const text = document.getElementById('loading-text');

  const steps = [
    [10,  'Loading player database…'],
    [30,  'Preparing team rosters…'],
    [55,  'Configuring AI franchises…'],
    [75,  'Setting up the auction house…'],
    [92,  'Almost ready…'],
    [100, 'Welcome to the auction!'],
  ];

  let i = 0;
  const tick = () => {
    if (i >= steps.length) {
      setTimeout(() => {
        showScreen('screen-home');
        renderHomeParticles();
      }, 400);
      return;
    }
    const [pct, msg] = steps[i++];
    if (bar)  bar.style.width  = pct + '%';
    if (text) text.textContent = msg;
    setTimeout(tick, 350);
  };

  // Fire after the DOM is fully ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tick);
  } else {
    tick();
  }
})();

/* ─────────────────────────────────────────────────
   APP INIT  (runs after DOM ready)
───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  /* Firebase */
  FirebaseService.init();

  /* Settings */
  _initSettingsScreen();

  /* Lobby */
  LobbyEngine.init();

  /* Bind all navigation buttons */
  _bindHomeScreen();
  _bindTeamSelectScreen();
  _bindSPSetupScreen();
  _bindAuctionScreen();
  _bindDashboardScreen();
  _bindResultsScreen();
  _bindSettingsScreen();

});

/* ─────────────────────────────────────────────────
   HOME SCREEN
───────────────────────────────────────────────── */
function _bindHomeScreen() {
  const btnSP  = document.getElementById('btn-single-player');
  const btnMP  = document.getElementById('btn-multiplayer');
  const btnSet = document.getElementById('btn-settings');

  if (btnSP) btnSP.addEventListener('click', () => {
    renderTeamGrid();       // populate team selection grid
    showScreen('screen-team-select');
    // Store which flow we're going to
    App.flow = 'singleplayer';
  });

  if (btnMP) btnMP.addEventListener('click', () => {
    renderTeamGrid();
    showScreen('screen-team-select');
    App.flow = 'multiplayer';
  });

  if (btnSet) btnSet.addEventListener('click', () => {
    showScreen('screen-settings');
  });
}

/* ─────────────────────────────────────────────────
   TEAM SELECTION SCREEN
───────────────────────────────────────────────── */
function _bindTeamSelectScreen() {
  const btnBack    = document.getElementById('back-from-team-select');
  const btnConfirm = document.getElementById('btn-confirm-team');

  if (btnBack) btnBack.addEventListener('click', () => showScreen('screen-home'));

  if (btnConfirm) btnConfirm.addEventListener('click', () => {
    const teamId = getSelectedTeamId();
    if (!teamId) { showToast('Please select a team.', 'error'); return; }

    if (App.flow === 'multiplayer') {
      showScreen('screen-lobby');
    } else {
      renderSetupTeamPreview(teamId);
      showScreen('screen-sp-setup');
    }
  });
}

/* ─────────────────────────────────────────────────
   SINGLE PLAYER SETUP SCREEN
───────────────────────────────────────────────── */
function _bindSPSetupScreen() {
  const btnBack  = document.getElementById('back-from-sp-setup');
  const btnStart = document.getElementById('btn-start-auction');

  if (btnBack) btnBack.addEventListener('click', () => showScreen('screen-team-select'));

  if (btnStart) btnStart.addEventListener('click', () => {
    const teamId = getSelectedTeamId();
    if (!teamId) { showToast('No team selected.', 'error'); return; }

    // Read setup form values
    const purse    = parseFloat(document.getElementById('setup-purse')?.value   || 80);
    const squad    = parseInt(document.getElementById('setup-squad-size')?.value || 15);
    const timer    = parseInt(document.getElementById('setup-timer')?.value      || 20);
    const diff     = document.getElementById('setup-difficulty')?.value          || 'medium';

    updateRuntimeConfig({
      auctionPurse:  purse,
      maxSquadSize:  squad,
      timerDuration: timer,
      difficulty:    diff,
    });

    const settings = {
      auctionPurse:  RUNTIME_CONFIG.auctionPurse,
      maxSquadSize:  RUNTIME_CONFIG.maxSquadSize,
      timerDuration: RUNTIME_CONFIG.timerDuration,
      difficulty:    RUNTIME_CONFIG.difficulty,
    };

    // Check for saved game
    if (Storage.hasSave()) {
      const saved = Storage.loadGame();
      if (saved && saved.playerTeamId === teamId) {
        if (confirm('A saved auction was found. Continue from where you left off?')) {
          showScreen('screen-auction');
          AuctionEngine.restoreFromSnapshot(saved);
          return;
        } else {
          Storage.clearSave();
        }
      }
    }

    showScreen('screen-auction');
    AuctionEngine.startSinglePlayer(teamId, settings);
  });
}

/* ─────────────────────────────────────────────────
   AUCTION SCREEN
───────────────────────────────────────────────── */
function _bindAuctionScreen() {

  /* Bid buttons */
  document.getElementById('btn-bid-025')?.addEventListener('click', () => AuctionEngine.placeBid(0.25));
  document.getElementById('btn-bid-050')?.addEventListener('click', () => AuctionEngine.placeBid(0.50));
  document.getElementById('btn-bid-100')?.addEventListener('click', () => AuctionEngine.placeBid(1.00));

  /* Pass */
  document.getElementById('btn-pass')?.addEventListener('click', () => AuctionEngine.passPlayer());

  /* Skip */
  document.getElementById('btn-skip-player')?.addEventListener('click', () => AuctionEngine.skipPlayer());

  /* View squads */
  document.getElementById('btn-view-squads')?.addEventListener('click', () => {
    const state = AuctionEngine.getState();
    if (state) {
      DashboardEngine.open(state.teamStates, state.playerTeamId);
    }
  });

  /* Toggle commentary panel */
  document.getElementById('btn-toggle-commentary')?.addEventListener('click', () => {
    const panel = document.getElementById('commentary-panel');
    if (panel) {
      const hidden = panel.style.display === 'none';
      panel.style.display = hidden ? '' : 'none';
    }
  });
}

/* ─────────────────────────────────────────────────
   DASHBOARD MODAL
───────────────────────────────────────────────── */
function _bindDashboardScreen() {
  document.getElementById('close-dashboard')?.addEventListener('click', DashboardEngine.close);
  document.getElementById('modal-overlay')?.addEventListener('click', DashboardEngine.close);
}

/* ─────────────────────────────────────────────────
   RESULTS SCREEN
───────────────────────────────────────────────── */
function _bindResultsScreen() {
  document.getElementById('btn-play-again')?.addEventListener('click', () => {
    Storage.clearSave();
    renderTeamGrid();
    App.flow = 'singleplayer';
    showScreen('screen-team-select');
  });

  document.getElementById('btn-results-home')?.addEventListener('click', () => {
    Storage.clearSave();
    showScreen('screen-home');
  });
}

/* ─────────────────────────────────────────────────
   SETTINGS SCREEN
───────────────────────────────────────────────── */
function _bindSettingsScreen() {
  document.getElementById('back-from-settings')?.addEventListener('click', () => showScreen('screen-home'));

  document.getElementById('btn-clear-save')?.addEventListener('click', () => {
    Storage.clearSave();
    showToast('Saved game cleared.', 'success');
  });

  document.getElementById('btn-export-squad')?.addEventListener('click', () => {
    const state = AuctionEngine.getState();
    if (state) {
      Storage.exportSquads(state.teamStates);
    } else {
      showToast('No active auction to export.', 'error');
    }
  });
}

function _initSettingsScreen() {
  const grid = document.getElementById('settings-grid');
  if (!grid) return;

  // Render settings rows from current RUNTIME_CONFIG
  grid.innerHTML = `
    <div class="settings-row">
      <div class="settings-row-info">
        <span class="settings-row-label">Auction Purse</span>
        <span class="settings-row-desc">Starting budget for each franchise</span>
      </div>
      <select class="form-select" id="s-purse">
        <option value="80"  ${RUNTIME_CONFIG.auctionPurse === 80  ? 'selected' : ''}>₹80 Crore (Standard)</option>
        <option value="100" ${RUNTIME_CONFIG.auctionPurse === 100 ? 'selected' : ''}>₹100 Crore (High)</option>
        <option value="120" ${RUNTIME_CONFIG.auctionPurse === 120 ? 'selected' : ''}>₹120 Crore (Mega)</option>
      </select>
    </div>
    <div class="settings-row">
      <div class="settings-row-info">
        <span class="settings-row-label">Max Squad Size</span>
        <span class="settings-row-desc">Maximum players each team may buy</span>
      </div>
      <select class="form-select" id="s-squad">
        <option value="15" ${RUNTIME_CONFIG.maxSquadSize === 15 ? 'selected' : ''}>15 Players</option>
        <option value="20" ${RUNTIME_CONFIG.maxSquadSize === 20 ? 'selected' : ''}>20 Players</option>
        <option value="25" ${RUNTIME_CONFIG.maxSquadSize === 25 ? 'selected' : ''}>25 Players</option>
      </select>
    </div>
    <div class="settings-row">
      <div class="settings-row-info">
        <span class="settings-row-label">Bid Timer</span>
        <span class="settings-row-desc">Seconds allowed per bid round</span>
      </div>
      <select class="form-select" id="s-timer">
        <option value="15" ${RUNTIME_CONFIG.timerDuration === 15 ? 'selected' : ''}>15 Seconds (Fast)</option>
        <option value="20" ${RUNTIME_CONFIG.timerDuration === 20 ? 'selected' : ''}>20 Seconds</option>
        <option value="30" ${RUNTIME_CONFIG.timerDuration === 30 ? 'selected' : ''}>30 Seconds</option>
      </select>
    </div>
    <div class="settings-row">
      <div class="settings-row-info">
        <span class="settings-row-label">AI Difficulty</span>
        <span class="settings-row-desc">How aggressively AI franchises bid</span>
      </div>
      <select class="form-select" id="s-diff">
        <option value="easy"   ${RUNTIME_CONFIG.difficulty === 'easy'   ? 'selected' : ''}>Easy</option>
        <option value="medium" ${RUNTIME_CONFIG.difficulty === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="hard"   ${RUNTIME_CONFIG.difficulty === 'hard'   ? 'selected' : ''}>Hard</option>
      </select>
    </div>
  `;

  // Live-save on change
  ['s-purse', 's-squad', 's-timer', 's-diff'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', _saveSettingsFromForm);
  });
}

function _saveSettingsFromForm() {
  updateRuntimeConfig({
    auctionPurse:  parseFloat(document.getElementById('s-purse')?.value  || 80),
    maxSquadSize:  parseInt(document.getElementById('s-squad')?.value     || 15),
    timerDuration: parseInt(document.getElementById('s-timer')?.value     || 20),
    difficulty:    document.getElementById('s-diff')?.value               || 'medium',
  });
  showToast('Settings saved.', 'success', 1600);
}

/* ─────────────────────────────────────────────────
   HOME PARTICLES  (decorative background dots)
───────────────────────────────────────────────── */
function renderHomeParticles() {
  const container = document.getElementById('home-particles');
  if (!container) return;

  container.innerHTML = '';
  const count = 30;

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'particle';
    dot.style.cssText = `
      left: ${Math.random() * 100}%;
      top:  ${Math.random() * 100}%;
      --dur:   ${6 + Math.random() * 10}s;
      --delay: ${Math.random() * 8}s;
      width:   ${Math.random() < 0.3 ? 3 : 2}px;
      height:  ${Math.random() < 0.3 ? 3 : 2}px;
      opacity: ${0.2 + Math.random() * 0.5};
    `;
    container.appendChild(dot);
  }
}

/* ─────────────────────────────────────────────────
   GLOBAL APP NAMESPACE  (lightweight state bus)
───────────────────────────────────────────────── */
const App = {
  flow: 'singleplayer',   // 'singleplayer' | 'multiplayer'
};