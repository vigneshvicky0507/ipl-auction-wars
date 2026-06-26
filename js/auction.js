/* ================================================
   IPL AUCTION WARS — js/auction.js
   Core auction engine: player queue, timer,
   bidding logic, AI orchestration, commentary.
   ================================================ */

'use strict';

const AuctionEngine = (() => {

  /* ── State ──────────────────────────────────────── */
  let _state = null;   // full runtime state (see _buildInitialState)

  /* ── Commentary lines ───────────────────────────── */
  const COMMENTARY = {
    intro: [
      p => `Ladies and gentlemen, please welcome ${p.name} to the auction stage!`,
      p => `Up next — ${p.name}, the ${p.country} ${getRoleDisplay(p.role)}.`,
      p => `And here comes ${p.name}! Base price ₹${p.basePrice} Crore.`,
      p => `The auctioneer calls for ${p.name} — rated ${p.rating} overall!`,
    ],
    bid: [
      (t, a) => `${t} enters the bidding at ₹${a.toFixed(2)} Cr!`,
      (t, a) => `${t} steps up — ₹${a.toFixed(2)} Crore on the table.`,
      (t, a) => `${t} bids ₹${a.toFixed(2)} Crore!`,
      (t, a) => `${t} raises it to ₹${a.toFixed(2)} Crore.`,
    ],
    pass: [
      t => `${t} passes.`,
      t => `${t} decides not to bid.`,
      t => `${t} steps back.`,
    ],
    goingOnce: [
      (t, a) => `Going once — ₹${a.toFixed(2)} Crore to ${t}…`,
    ],
    goingTwice: [
      (t, a) => `Going twice — ₹${a.toFixed(2)} Crore, ${t} still leading!`,
    ],
    sold: [
      (t, a, p) => `🔨 SOLD! ${p.name} goes to ${t} for ₹${a.toFixed(2)} Crore!`,
    ],
    unsold: [
      p => `No bids received. ${p.name} is UNSOLD.`,
      p => `${p.name} goes unsold — may return in the accelerated round.`,
    ],
    war: [
      (a, b) => `It's a bidding war between ${a} and ${b}!`,
      (a, b) => `${a} and ${b} are going head to head!`,
    ],
  };

  /* ── Build initial state ────────────────────────── */
  function _buildInitialState(playerTeamId, settings) {
    const purse       = settings.auctionPurse || RUNTIME_CONFIG.auctionPurse;
    const teamStates  = initTeamStates(purse);
    const playerList  = buildAuctionPlayerList();
    const aiTeamIds   = IPL_TEAMS.map(t => t.id).filter(id => id !== playerTeamId);

    AIEngine.assignStrategies(aiTeamIds);

    return {
      mode:             'singleplayer',    // singleplayer | multiplayer
      playerTeamId,
      settings,
      teamStates,
      playerList,                          // full ordered list
      currentIndex:     0,
      currentPlayer:    null,
      currentBid:       0,
      currentLeaderId:  null,
      passedTeams:      new Set(),
      bidHistory:       [],
      soldPlayers:      [],
      unsoldPlayers:    [],
      auctionSetIndex:  0,
      phase:            'idle',            // idle | bidding | going_once | going_twice | result
      timerValue:       settings.timerDuration || CONFIG.BID_TIMER_DEFAULT,
      timerMax:         settings.timerDuration || CONFIG.BID_TIMER_DEFAULT,
      _timerInterval:   null,
      _aiTimeouts:      [],
      isAccelerated:    false,
      roomCode:         null,
    };
  }

  /* ── Public: Start Single Player ────────────────── */
  function startSinglePlayer(playerTeamId, settings) {
    _state = _buildInitialState(playerTeamId, settings);
    _state.mode = 'singleplayer';

    _renderFullSidebar();
    _advanceToNextPlayer();
  }

  /* ── Public: Start Multiplayer ───────────────────── */
  function startMultiplayer(playerTeamId, settings, roomCode) {
    _state = _buildInitialState(playerTeamId, settings);
    _state.mode = 'multiplayer';
    _state.roomCode = roomCode;

    _renderFullSidebar();
    _advanceToNextPlayer();
  }

  /* ── Advance to next player ─────────────────────── */
  function _advanceToNextPlayer() {
    _stopTimer();
    _clearAITimeouts();

    const list = _state.playerList;

    // All players in main list done → go to accelerated
    if (_state.currentIndex >= list.length) {
      if (!_state.isAccelerated && _state.unsoldPlayers.length > 0) {
        _startAcceleratedAuction();
      } else {
        _finishAuction();
      }
      return;
    }

    const player = list[_state.currentIndex];
    _state.currentIndex++;
    _state.currentPlayer   = player;
    _state.currentBid      = player.basePrice;
    _state.currentLeaderId = null;
    _state.passedTeams     = new Set();
    _state.bidHistory      = [];
    _state.phase           = 'bidding';

    // Update set badge
    const setDef = CONFIG.AUCTION_SETS.find(s => s.id === player.set);
    setText('auction-set-badge', setDef ? `${setDef.emoji} ${setDef.label.toUpperCase()}` : '');
    setText('auction-player-count', `Player ${_state.currentIndex} of ${list.length}`);

    // Render player card
    renderPlayerCard(player);
    _clearBidHistory();
    _clearGoingDisplay();

    // Auctioneer intro line
    const introLine = pickRandom(COMMENTARY.intro)(player);
    _setAuctioneerSpeech(introLine);
    _addCommentary(introLine, 'highlight');

    // Update button states
    _updateBidButtons();
    _renderTeamPurses();

    // Auto-save
    Storage.saveGame(_getStateSnapshot());

    // Start timer after a brief dramatic pause
    setTimeout(() => {
      _startTimer();
      _scheduleAIBids();
    }, 900);
  }

  /* ── Timer ──────────────────────────────────────── */
  function _startTimer() {
    const isAccel = _state.isAccelerated;
    const max     = isAccel ? CONFIG.BID_TIMER_ACCELERATED : _state.settings.timerDuration;
    _state.timerValue = max;
    _state.timerMax   = max;
    _updateTimerDisplay(max, max);

    _state._timerInterval = setInterval(() => {
      _state.timerValue--;
      _updateTimerDisplay(_state.timerValue, max);

      if (_state.timerValue <= 0) {
        _stopTimer();
        _onTimerExpired();
      }
    }, 1000);
  }

  function _stopTimer() {
    if (_state && _state._timerInterval) {
      clearInterval(_state._timerInterval);
      _state._timerInterval = null;
    }
  }

  function _resetTimer() {
    _stopTimer();
    _startTimer();
  }

  function _updateTimerDisplay(value, max) {
    const timerEl = document.getElementById('bid-timer');
    const ringEl  = document.getElementById('timer-ring-fg');
    if (!timerEl || !ringEl) return;

    timerEl.textContent = value;
    const circumference = 163.4;
    const offset = circumference * (1 - value / max);
    ringEl.style.strokeDashoffset = offset;

    const urgent = value <= 5;
    timerEl.classList.toggle('urgent', urgent);
    ringEl.classList.toggle('urgent', urgent);
  }

  /* ── Timer expired → Going Once / Twice / Sold ── */
  function _onTimerExpired() {
    if (!_state.currentLeaderId) {
      // No bid at all
      _handleUnsold();
      return;
    }

    if (_state.phase === 'bidding') {
      _state.phase = 'going_once';
      const line = pickRandom(COMMENTARY.goingOnce)(_state.currentLeaderId, _state.currentBid);
      _setAuctioneerSpeech(line);
      _addCommentary(line);
      setText('going-display', 'Going once…');
      setTimeout(() => {
        _state.phase = 'going_twice';
        const line2 = pickRandom(COMMENTARY.goingTwice)(_state.currentLeaderId, _state.currentBid);
        _setAuctioneerSpeech(line2);
        _addCommentary(line2);
        setText('going-display', 'Going twice…');
        setTimeout(() => _handleSold(), (CONFIG.GOING_TWICE_DELAY * 1000));
      }, CONFIG.GOING_ONCE_DELAY * 1000);
    }
  }

  /* ── Sold ───────────────────────────────────────── */
  function _handleSold() {
    _stopTimer();
    _clearAITimeouts();
    _clearGoingDisplay();

    const player  = _state.currentPlayer;
    const teamId  = _state.currentLeaderId;
    const amount  = _state.currentBid;
    const ts      = _state.teamStates[teamId];

    // Update team state
    ts.squad.push({ ...player, soldPrice: amount });
    ts.remainingPurse = roundBid(ts.remainingPurse - amount);
    ts.totalSpent     = roundBid(ts.totalSpent + amount);

    // Record
    _state.soldPlayers.push({ player, teamId, amount });
    _state.phase = 'result';

    // Commentary
    const soldLine = COMMENTARY.sold[0](ts.abbr, amount, player);
    _setAuctioneerSpeech(soldLine);
    _addCommentary(soldLine, 'sold');

    // Visuals
    renderAuctionResult('sold', ts.abbr, amount);
    showHammer('SOLD!');
    _renderTeamPurses();

    // Next player
    setTimeout(() => _advanceToNextPlayer(), CONFIG.NEXT_PLAYER_DELAY + 800);
  }

  /* ── Unsold ─────────────────────────────────────── */
  function _handleUnsold() {
    _stopTimer();
    _clearAITimeouts();
    _clearGoingDisplay();

    const player = _state.currentPlayer;
    _state.unsoldPlayers.push(player);
    _state.phase = 'result';

    const line = pickRandom(COMMENTARY.unsold)(player);
    _setAuctioneerSpeech(line);
    _addCommentary(line, 'unsold');

    renderAuctionResult('unsold', '', 0);
    showHammer('UNSOLD');

    setTimeout(() => _advanceToNextPlayer(), CONFIG.NEXT_PLAYER_DELAY);
  }

  /* ── Accelerated Auction ────────────────────────── */
  function _startAcceleratedAuction() {
    _state.isAccelerated = true;
    _state.playerList    = [..._state.unsoldPlayers];
    _state.unsoldPlayers = [];
    _state.currentIndex  = 0;

    const setDef = CONFIG.AUCTION_SETS.find(s => s.id === 'accelerated');
    showToast(`⚡ Accelerated Auction — ${_state.playerList.length} unsold players`, 'gold', 4000);
    _addCommentary('⚡ ACCELERATED AUCTION — Unsold players get one last chance!', 'highlight');

    setText('auction-set-badge', '⚡ ACCELERATED AUCTION');
    _advanceToNextPlayer();
  }

  /* ── Finish Auction ─────────────────────────────── */
  function _finishAuction() {
    _stopTimer();
    Storage.clearSave();

    // Log history
    const summary = {
      playerTeam:  _state.playerTeamId,
      soldCount:   _state.soldPlayers.length,
      unsoldCount: _state.unsoldPlayers.length,
      teamStates:  _getStateSnapshot().teamStates,
    };
    Storage.appendHistory(summary);

    // Show results screen
    ResultsEngine.render(_state.teamStates, _state.soldPlayers, _state.playerTeamId);
    showScreen('screen-results');
  }

  /* ── Place Bid (player action) ───────────────────── */
  function placeBid(increment) {
    if (_state.phase !== 'bidding' && _state.phase !== 'going_once' && _state.phase !== 'going_twice') return;
    if (_state.passedTeams.has(_state.playerTeamId)) return;

    const ts      = _state.teamStates[_state.playerTeamId];
    const newBid  = roundBid(_state.currentBid + increment);

    if (!canTeamBid(ts, newBid, _state.currentPlayer)) {
      showToast('Cannot bid — insufficient purse or squad/overseas limit reached.', 'error');
      return;
    }

    _applyBid(_state.playerTeamId, newBid);
  }

  function passPlayer() {
    if (_state.passedTeams.has(_state.playerTeamId)) return;
    _state.passedTeams.add(_state.playerTeamId);

    const ts   = _state.teamStates[_state.playerTeamId];
    const line = pickRandom(COMMENTARY.pass)(ts.abbr);
    _addCommentary(line);
    _setAuctioneerSpeech(line);
    _addBidHistoryItem(ts.abbr, null, true);
    _updateBidButtons();
    _renderTeamPurses();
    _checkAllPassed();
  }
function skipPlayer() {

    _stopTimer();
    _clearAITimeouts();

    const aiTeams = IPL_TEAMS
        .map(t => t.id)
        .filter(id => id !== _state.playerTeamId);

    const availableTeams = aiTeams.filter(id => {
        const ts = _state.teamStates[id];
        return canTeamBid(ts, _state.currentPlayer.basePrice, _state.currentPlayer);
    });

    if (availableTeams.length === 0) {
        _handleUnsold();
        return;
    }

    const winner =
        availableTeams[Math.floor(Math.random() * availableTeams.length)];

    _state.currentLeaderId = winner;
    _state.currentBid = _state.currentPlayer.basePrice;

    _handleSold();
}
  

  /* ── Apply a bid (any team) ─────────────────────── */
  function _applyBid(teamId, amount) {
    _state.currentBid      = amount;
    _state.currentLeaderId = teamId;
    _state.phase           = 'bidding';

    const ts = _state.teamStates[teamId];

    // Commentary
    const line = pickRandom(COMMENTARY.bid)(ts.abbr, amount);
    _addCommentary(line, teamId === _state.playerTeamId ? 'highlight' : '');
    _setAuctioneerSpeech(line);

    // Bid history row
    _addBidHistoryItem(ts.abbr, amount, false);

    // Update displays
    _updateCurrentBidDisplay(amount, ts.abbr);
    _clearGoingDisplay();

    // Reset timer
    _resetTimer();

    // Reschedule AI (exclude just-bidder)
    _clearAITimeouts();
    _scheduleAIBids(teamId);

    // Save
    Storage.saveGame(_getStateSnapshot());

    // Multiplayer: push to Firestore
    if (_state.mode === 'multiplayer' && _state.roomCode) {
      FirebaseService.recordBid(_state.roomCode, teamId, amount);
    }
  }

  /* ── Check if all active teams have passed ───────── */
  function _checkAllPassed() {
    const activeCan = IPL_TEAMS.filter(t => {
      const ts = _state.teamStates[t.id];
      return !_state.passedTeams.has(t.id) && canTeamBid(ts, _state.currentBid + CONFIG.BID_INCREMENTS[0], _state.currentPlayer);
    });

    if (activeCan.length === 0) {
      _stopTimer();
      _clearAITimeouts();
      if (_state.currentLeaderId) {
        _handleSold();
      } else {
        _handleUnsold();
      }
    }
  }

  /* ── AI Bidding Orchestration ────────────────────── */
  function _scheduleAIBids(excludeTeamId = null) {
    const aiTeams = IPL_TEAMS
      .map(t => t.id)
      .filter(id =>
        id !== _state.playerTeamId &&
        id !== excludeTeamId &&
        id !== _state.currentLeaderId &&
        !_state.passedTeams.has(id)
      );

    shuffleArray(aiTeams);

    aiTeams.forEach((teamId, idx) => {
      const delay = AIEngine.getThinkTime(teamId) + idx * 300;

      const timeout = setTimeout(() => {
        if (_state.phase !== 'bidding') return;
        if (_state.passedTeams.has(teamId)) return;

        const ts     = _state.teamStates[teamId];
        const minBid = roundBid(_state.currentBid + CONFIG.BID_INCREMENTS[0]);
        const result = AIEngine.decide(
          teamId, ts, _state.currentPlayer,
          _state.currentBid, _state.currentLeaderId,
          minBid, RUNTIME_CONFIG.difficulty
        );

        if (result.bid) {
          _applyBid(teamId, result.amount);
        } else {
          // AI passes
          _state.passedTeams.add(teamId);
          const passLine = pickRandom(COMMENTARY.pass)(ts.abbr);
          _addCommentary(passLine);
          _addBidHistoryItem(ts.abbr, null, true);
          _renderTeamPurses();
          _checkAllPassed();
        }
      }, delay);

      _state._aiTimeouts.push(timeout);
    });
  }

  function _clearAITimeouts() {
    if (_state && _state._aiTimeouts) {
      _state._aiTimeouts.forEach(t => clearTimeout(t));
      _state._aiTimeouts = [];
    }
  }

  /* ── UI helpers ──────────────────────────────────── */

  function _updateCurrentBidDisplay(amount, teamAbbr) {
    const amountEl = document.getElementById('current-bid-amount');
    const leaderEl = document.getElementById('current-bid-leader');
    if (amountEl) {
      amountEl.textContent = formatCrore(amount);
      amountEl.classList.remove('updated');
      void amountEl.offsetWidth;
      amountEl.classList.add('updated');
    }
    if (leaderEl) leaderEl.textContent = teamAbbr;
  }

  function _updateBidButtons() {
    if (!_state) return;
    const hasPassed    = _state.passedTeams.has(_state.playerTeamId);
    const ts           = _state.teamStates[_state.playerTeamId];
    const isLeading    = _state.currentLeaderId === _state.playerTeamId;
    const inBidPhase   = _state.phase === 'bidding';

    CONFIG.BID_INCREMENTS.forEach((inc, i) => {
      const btn     = document.getElementById(`btn-bid-0${i === 0 ? '25' : i === 1 ? '50' : '100'}`);
      if (!btn) return;
      const newBid  = roundBid(_state.currentBid + inc);
      const canBid  = inBidPhase && !hasPassed && !isLeading && canTeamBid(ts, newBid, _state.currentPlayer);
      btn.disabled  = !canBid;
    });

    const passBtn = document.getElementById('btn-pass');
    if (passBtn) passBtn.disabled = hasPassed || !inBidPhase;

    const skipBtn = document.getElementById('btn-skip-player');
    if (skipBtn) skipBtn.disabled = hasPassed;
  }

  function _renderFullSidebar() {
    renderTeamPurseSidebar(
      _state.teamStates,
      _state.playerTeamId,
      _state.currentLeaderId,
      _state.passedTeams
    );
  }

  function _renderTeamPurses() {
    renderTeamPurseSidebar(
      _state.teamStates,
      _state.playerTeamId,
      _state.currentLeaderId,
      _state.passedTeams
    );
  }

  function _setAuctioneerSpeech(text) {
    setText('auctioneer-speech', `"${text}"`);
  }

  function _addCommentary(line, type = '') {
    const list = document.getElementById('commentary-list');
    if (!list) return;

    const el = document.createElement('div');
    el.className = `commentary-line ${type}`;
    el.textContent = line;
    list.prepend(el);   // newest on top

    // Cap length
    while (list.children.length > CONFIG.COMMENTARY_MAX_LINES) {
      list.lastChild.remove();
    }
  }

  function _addBidHistoryItem(teamAbbr, amount, isPassed) {
    const list = document.getElementById('bid-history-list');
    if (!list) return;

    const el = document.createElement('div');
    el.className = `bid-history-item${isPassed ? ' pass-item' : ''}`;
    el.innerHTML = `
      <span class="bid-history-team">${teamAbbr}</span>
      <span class="bid-history-amount">${isPassed ? 'PASS' : formatCrore(amount)}</span>
    `;
    list.prepend(el);

    while (list.children.length > CONFIG.BID_HISTORY_MAX) {
      list.lastChild.remove();
    }
  }

  function _clearBidHistory() {
    const list = document.getElementById('bid-history-list');
    if (list) list.innerHTML = '';
  }

  function _clearGoingDisplay() {
    setText('going-display', '');
  }

  /* ── State snapshot (for storage / firebase) ─────── */
  function _getStateSnapshot() {
    return {
      mode:            _state.mode,
      playerTeamId:    _state.playerTeamId,
      settings:        _state.settings,
      teamStates:      _state.teamStates,
      currentIndex:    _state.currentIndex,
      soldPlayers:     _state.soldPlayers,
      unsoldPlayers:   _state.unsoldPlayers,
      isAccelerated:   _state.isAccelerated,
      playerListIds:   _state.playerList.map(p => p.id),
    };
  }

  /**
   * Restore from a saved snapshot (continue game).
   */
  function restoreFromSnapshot(snapshot) {
    const rebuilt = _buildInitialState(snapshot.playerTeamId, snapshot.settings);
    rebuilt.teamStates    = snapshot.teamStates;
    rebuilt.currentIndex  = snapshot.currentIndex;
    rebuilt.soldPlayers   = snapshot.soldPlayers;
    rebuilt.unsoldPlayers = snapshot.unsoldPlayers;
    rebuilt.isAccelerated = snapshot.isAccelerated;
    rebuilt.playerList    = snapshot.playerListIds.map(id => getPlayerById(id)).filter(Boolean);

    _state = rebuilt;
    _renderFullSidebar();
    showToast('Auction resumed!', 'success');
    _advanceToNextPlayer();
  }

  /* ── Public getters ─────────────────────────────── */
  function getState()      { return _state; }
  function getTeamStates() { return _state ? _state.teamStates : {}; }

  /* ── Public API ─────────────────────────────────── */
  return {
    startSinglePlayer,
    startMultiplayer,
    placeBid,
    passPlayer,
    skipPlayer,
    restoreFromSnapshot,
    getState,
    getTeamStates,
  };

})();