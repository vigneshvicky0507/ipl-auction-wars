/* ================================================
   IPL AUCTION WARS — js/dashboard.js
   Squad Dashboard modal — view any team's squad
   during or after the auction.
   ================================================ */

'use strict';

const DashboardEngine = (() => {

  let _teamStates   = {};
  let _playerTeamId = null;
  let _activeTeamId = null;

  /* ── Open / Close ───────────────────────────────── */

  /**
   * Open the squad dashboard modal.
   * @param {object} teamStates   current runtime team states
   * @param {string} playerTeamId the human player's team id
   * @param {string} [openTeamId] which tab to open first (default: player's)
   */
  function open(teamStates, playerTeamId, openTeamId) {
    _teamStates   = teamStates;
    _playerTeamId = playerTeamId;
    _activeTeamId = openTeamId || playerTeamId;

    _buildTabs();
    _renderSquad(_activeTeamId);
    showScreen('screen-dashboard');
  }

  function close() {
    // Return to the auction screen
    showScreen('screen-auction');
  }

  /* ── Build tabs ─────────────────────────────────── */
  function _buildTabs() {
    const tabsEl = document.querySelector('.dashboard-tabs');
    if (!tabsEl) return;

    // Build tab for every team, player's team first
    const ordered = [
      _playerTeamId,
      ...IPL_TEAMS.map(t => t.id).filter(id => id !== _playerTeamId),
    ];

    tabsEl.innerHTML = ordered.map(teamId => {
      const ts   = _teamStates[teamId];
      const team = getTeamById(teamId);
      if (!ts || !team) return '';

      const isActive = teamId === _activeTeamId;
      const label    = teamId === _playerTeamId ? `${team.abbr} (You)` : team.abbr;

      return `
        <button
          class="dashboard-tab${isActive ? ' active' : ''}"
          data-team-id="${teamId}"
          title="${team.name}"
        >${label}</button>
      `;
    }).join('');

    // Attach tab click events
    tabsEl.querySelectorAll('.dashboard-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        _activeTeamId = btn.dataset.teamId;
        tabsEl.querySelectorAll('.dashboard-tab').forEach(b =>
          b.classList.toggle('active', b.dataset.teamId === _activeTeamId)
        );
        _renderSquad(_activeTeamId);
      });
    });
  }

  /* ── Render a team's squad ───────────────────────── */
  function _renderSquad(teamId) {
    const ts   = _teamStates[teamId];
    const team = getTeamById(teamId);
    const body = document.getElementById('dashboard-body');
    if (!ts || !team || !body) return;

    // Update modal title
    setText('dashboard-title', `${team.name} — Squad`);

    const stats = getSquadStats(ts);

    // Summary strip
    const summaryHTML = `
      <div class="dashboard-team-summary">
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Players</span>
          <span class="dashboard-stat-value">${stats.count}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Purse Left</span>
          <span class="dashboard-stat-value" style="color:var(--c-gold)">${formatCrore(ts.remainingPurse)}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Spent</span>
          <span class="dashboard-stat-value">${formatCrore(stats.totalSpent)}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Avg Rating</span>
          <span class="dashboard-stat-value">${stats.avgRating || '—'}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Overseas</span>
          <span class="dashboard-stat-value">${stats.overseas} / ${CONFIG.OVERSEAS_LIMIT}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Batsmen</span>
          <span class="dashboard-stat-value" style="color:var(--c-bat)">${stats.batsmen}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Bowlers</span>
          <span class="dashboard-stat-value" style="color:var(--c-bowl)">${stats.bowlers}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">All-Rounders</span>
          <span class="dashboard-stat-value" style="color:var(--c-all)">${stats.allRounders}</span>
        </div>
        <div class="dashboard-stat-block">
          <span class="dashboard-stat-label">Keepers</span>
          <span class="dashboard-stat-value" style="color:var(--c-wk)">${stats.keepers}</span>
        </div>
      </div>
    `;

    // Squad grouped by role
    const roles = [
      { key: 'BAT',  label: 'Batsmen',        color: 'var(--c-bat)' },
      { key: 'BOWL', label: 'Bowlers',         color: 'var(--c-bowl)' },
      { key: 'ALL',  label: 'All-Rounders',    color: 'var(--c-all)' },
      { key: 'WK',   label: 'Wicket Keepers',  color: 'var(--c-wk)' },
    ];

    let squadHTML = '';

    if (ts.squad.length === 0) {
      squadHTML = `<div class="squad-empty">No players bought yet.</div>`;
    } else {
      roles.forEach(({ key, label, color }) => {
        const players = ts.squad.filter(p => p.role === key);
        if (!players.length) return;

        squadHTML += `
          <div class="dashboard-role-section">
            <div class="dashboard-role-title" style="color:${color}">${label} (${players.length})</div>
            <div class="dashboard-squad-grid">
              ${players.map(p => _playerCardHTML(p)).join('')}
            </div>
          </div>
        `;
      });
    }

    body.innerHTML = summaryHTML + squadHTML;
  }

  /* ── Individual player card HTML ────────────────── */
  function _playerCardHTML(player) {
    const roleClass = getRoleClass(player.role);
    const formLabel = getFormLabel(player.form);
    const intlBadge = player.country !== 'India'
      ? `<span style="font-size:10px;color:var(--c-info);margin-left:4px">🌏</span>`
      : '';

    return `
      <div class="squad-player-card">
        <div class="squad-player-header">
          <div class="squad-player-avatar">${player.emoji}</div>
          <div class="squad-player-name" title="${player.name}">${player.name}${intlBadge}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="role-badge role-${roleClass}">${getRoleDisplay(player.role)}</span>
          <span style="font-size:10px;color:var(--c-text-muted)">${player.country}</span>
        </div>
        <div class="squad-player-meta">
          <span class="squad-player-price">${formatCrore(player.soldPrice)}</span>
          <span class="squad-player-rating">⭐ ${player.rating}</span>
        </div>
        <div class="rating-bar-wrap" style="margin-top:4px">
          <div class="rating-bar-track">
            <div class="rating-bar-fill" style="width:${player.rating}%"></div>
          </div>
          <span style="font-size:10px;color:var(--c-text-muted)">${formLabel}</span>
        </div>
      </div>
    `;
  }

  /* ── Public API ─────────────────────────────────── */
  return { open, close };

})();