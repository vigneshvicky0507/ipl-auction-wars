/* ================================================
   IPL AUCTION WARS — js/lobby.js
   Multiplayer lobby: create / join rooms,
   player list sync via Firebase.
   ================================================ */

'use strict';

const LobbyEngine = (() => {

  let _currentRoom  = null;
  let _isHost       = false;
  let _playerName   = '';
  let _selectedTeam = null;

  /* ── Init: wire up lobby-screen events ──────────── */
  function init() {
    /* Tab switching */
    document.querySelectorAll('.lobby-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.lobby-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.lobby-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        const target = document.getElementById(`panel-${tab.dataset.tab}`);
        if (target) target.classList.add('active');
      });
    });

    /* Create Room */
    const btnCreate = document.getElementById('btn-create-room');
    if (btnCreate) btnCreate.addEventListener('click', _onCreateRoom);

    /* Join Room */
    const btnJoin = document.getElementById('btn-join-room');
    if (btnJoin) btnJoin.addEventListener('click', _onJoinRoom);

    /* Start MP Auction (host only) */
    const btnStart = document.getElementById('btn-start-mp-auction');
    if (btnStart) btnStart.addEventListener('click', _onStartMpAuction);
  }

  /* ── Create Room ────────────────────────────────── */
  async function _onCreateRoom() {
    const nameInput = document.getElementById('host-name');
    const name      = nameInput ? nameInput.value.trim() : '';

    if (!name) {
      showToast('Please enter your display name.', 'error');
      return;
    }

    const teamId = getSelectedTeamId();
    if (!teamId) {
      showToast('Please select a team first.', 'error');
      return;
    }

    if (!FirebaseService.isReady()) {
      showToast('Firebase not configured — multiplayer unavailable.', 'error');
      return;
    }

    _playerName   = name;
    _selectedTeam = teamId;
    _isHost       = true;

    const settings = {
      auctionPurse:  RUNTIME_CONFIG.auctionPurse,
      maxSquadSize:  RUNTIME_CONFIG.maxSquadSize,
      timerDuration: RUNTIME_CONFIG.timerDuration,
      difficulty:    RUNTIME_CONFIG.difficulty,
    };

    showToast('Creating room…', 'info', 1500);
    const code = await FirebaseService.createRoom(name, teamId, settings);

    if (!code) return;   // error already toasted in firebase.js

    _currentRoom = code;

    /* Show room code display */
    document.getElementById('room-code-display').style.display = 'flex';
    setText('room-code-value', code);

    /* Subscribe to live player list */
    FirebaseService.subscribeToRoom(code, roomData => {
      _updateLobbyPlayerList(roomData.players);

      /* If status flipped to 'auction', everyone starts */
      if (roomData.status === 'auction' && !_isHost) {
        _enterAuction(roomData);
      }
    });

    showToast(`Room ${code} created! Share the code.`, 'success', 4000);
  }

  /* ── Join Room ──────────────────────────────────── */
  async function _onJoinRoom() {
    const nameInput = document.getElementById('join-name');
    const codeInput = document.getElementById('join-code');
    const name      = nameInput ? nameInput.value.trim() : '';
    const code      = codeInput ? codeInput.value.trim().toUpperCase() : '';

    if (!name) { showToast('Please enter your display name.', 'error'); return; }
    if (code.length !== CONFIG.ROOM_CODE_LENGTH) {
      showToast(`Room code must be ${CONFIG.ROOM_CODE_LENGTH} characters.`, 'error');
      return;
    }

    const teamId = getSelectedTeamId();
    if (!teamId) { showToast('Please select a team first.', 'error'); return; }

    _playerName   = name;
    _selectedTeam = teamId;
    _isHost       = false;
    _currentRoom  = code;

    showToast('Joining room…', 'info', 1500);
    const roomData = await FirebaseService.joinRoom(code, name, teamId);
    if (!roomData) return;

    /* Subscribe to room updates — react when host starts */
    FirebaseService.subscribeToRoom(code, data => {
      _updateLobbyPlayerList(data.players);
      if (data.status === 'auction') {
        _enterAuction(data);
      }
    });

    showToast(`Joined room ${code}!`, 'success');
  }

  /* ── Start MP Auction (host only) ───────────────── */
  async function _onStartMpAuction() {
    if (!_isHost || !_currentRoom) return;

    const playerCount = document.querySelectorAll('.lobby-player-row').length;
    if (playerCount < 2) {
      showToast('Need at least 2 players to start.', 'error');
      return;
    }

    await FirebaseService.setRoomStatus(_currentRoom, 'auction');
    // This triggers the subscription callback for all participants
  }

  /* ── Enter Auction ──────────────────────────────── */
  function _enterAuction(roomData) {
    FirebaseService.detachAll();   // detach lobby listener

    const settings = roomData.settings || {};

    showScreen('screen-auction');
    AuctionEngine.startMultiplayer(_selectedTeam, settings, _currentRoom);
  }

  /* ── Update lobby player list UI ────────────────── */
  function _updateLobbyPlayerList(players) {
    const listEl = document.getElementById('lobby-players-list');
    if (!listEl) return;

    const entries = Object.values(players || {});
    if (!entries.length) {
      listEl.innerHTML = `
        <div class="lobby-waiting-indicator">
          <div class="waiting-dot"></div>
          <div class="waiting-dot"></div>
          <div class="waiting-dot"></div>
          <span>Waiting for players…</span>
        </div>`;
      return;
    }

    listEl.innerHTML = entries.map(player => {
      const team    = getTeamById(player.teamId);
      const teamBadge = team ? `${team.emoji} ${team.abbr}` : '—';
      const statusClass = player.isHost ? 'host-badge' : 'ready';
      const statusLabel = player.isHost ? '👑 Host' : '✓ Ready';

      return `
        <div class="lobby-player-row${player.isHost ? ' host' : ''}">
          <div class="lobby-player-avatar">${team ? team.emoji : '👤'}</div>
          <div class="lobby-player-name">${player.name} <span style="font-size:11px;color:var(--c-text-muted)">(${teamBadge})</span></div>
          <span class="lobby-player-status ${statusClass}">${statusLabel}</span>
        </div>
      `;
    }).join('');
  }

  /* ── Public API ─────────────────────────────────── */
  return { init };

})();