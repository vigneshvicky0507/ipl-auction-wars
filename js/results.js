/* ================================================
   IPL AUCTION WARS — js/results.js
   Results screen: awards computation, leaderboard,
   squad breakdown after auction completion.
   ================================================ */

'use strict';

const ResultsEngine = (() => {

  /* ── Entry point ────────────────────────────────── */

  /**
   * Compute awards and render the full results screen.
   * @param {object} teamStates   final runtime team states (keyed by id)
   * @param {Array}  soldPlayers  array of { player, teamId, amount }
   * @param {string} playerTeamId the human player's team id
   */
  function render(teamStates, soldPlayers, playerTeamId) {
    _renderAwards(teamStates, soldPlayers);
    _renderLeaderboard(teamStates, playerTeamId);
  }

  /* ── Awards ──────────────────────────────────────── */

  function _renderAwards(teamStates, soldPlayers) {
    const container = document.getElementById('results-awards');
    if (!container) return;

    const awards = _computeAwards(teamStates, soldPlayers);

    container.innerHTML = awards.map(a => `
      <div class="award-card">
        <div class="award-icon">${a.icon}</div>
        <div class="award-label">${a.label}</div>
        <div class="award-winner">${a.winner}</div>
        <div class="award-detail">${a.detail}</div>
      </div>
    `).join('');
  }

  function _computeAwards(teamStates, soldPlayers) {
    const teams    = Object.values(teamStates);
    const withSquad = teams.filter(ts => ts.squad.length > 0);

    /* 1. Best Squad — highest avg rating × squad completeness */
    const bestSquad = withSquad.reduce((best, ts) => {
      const stats = getSquadStats(ts);
      const score = stats.avgRating + ts.squad.length * 0.5;
      return score > (best.score || 0) ? { ts, score } : best;
    }, {});

    /* 2. Highest Rated Squad — pure avg rating */
    const highestRated = withSquad.reduce((best, ts) => {
      const avg = getSquadStats(ts).avgRating;
      return avg > (best.avg || 0) ? { ts, avg } : best;
    }, {});

    /* 3. Smartest Buyer — most remaining purse as % of start */
    const smartest = teams.reduce((best, ts) => {
      const pct = ts.remainingPurse / RUNTIME_CONFIG.auctionPurse;
      return pct > (best.pct || -1) ? { ts, pct } : best;
    }, {});

    /* 4. Biggest Signing — highest sold price */
    let biggestSigning = { player: null, teamId: null, amount: 0 };
    soldPlayers.forEach(({ player, teamId, amount }) => {
      if (amount > biggestSigning.amount) {
        biggestSigning = { player, teamId, amount };
      }
    });

    /* 5. Best Value — player with highest (rating / soldPrice) ratio */
    let bestValue = { player: null, teamId: null, ratio: 0 };
    soldPlayers.forEach(({ player, teamId, amount }) => {
      if (amount > 0) {
        const ratio = player.rating / amount;
        if (ratio > bestValue.ratio) {
          bestValue = { player, teamId, ratio };
        }
      }
    });

    /* 6. Most Balanced — team with smallest role-count variance */
    const balanced = withSquad.reduce((best, ts) => {
      const s = getSquadStats(ts);
      if (!ts.squad.length) return best;
      const counts = [s.batsmen, s.bowlers, s.allRounders, s.keepers];
      const mean   = counts.reduce((a, b) => a + b, 0) / counts.length;
      const variance = counts.reduce((sum, c) => sum + Math.pow(c - mean, 2), 0) / counts.length;
      return variance < (best.variance === undefined ? Infinity : best.variance)
        ? { ts, variance }
        : best;
    }, {});

    /* Build award objects */
    const teamName = id => {
      const t = getTeamById(id);
      return t ? t.abbr : id;
    };

    return [
      {
        icon:   '🏆',
        label:  'Best Squad',
        winner: bestSquad.ts ? getTeamById(bestSquad.ts.id)?.abbr || '—' : '—',
        detail: bestSquad.ts
          ? `Avg rating ${getSquadStats(bestSquad.ts).avgRating} · ${bestSquad.ts.squad.length} players`
          : 'N/A',
      },
      {
        icon:   '⭐',
        label:  'Highest Rated Squad',
        winner: highestRated.ts ? getTeamById(highestRated.ts.id)?.abbr || '—' : '—',
        detail: highestRated.ts
          ? `Average rating: ${highestRated.avg}`
          : 'N/A',
      },
      {
        icon:   '💰',
        label:  'Smartest Buyer',
        winner: smartest.ts ? getTeamById(smartest.ts.id)?.abbr || '—' : '—',
        detail: smartest.ts
          ? `${formatCrore(smartest.ts.remainingPurse)} remaining (${Math.round(smartest.pct * 100)}%)`
          : 'N/A',
      },
      {
        icon:   '🔥',
        label:  'Biggest Signing',
        winner: biggestSigning.player
          ? `${biggestSigning.player.name}`
          : '—',
        detail: biggestSigning.player
          ? `${teamName(biggestSigning.teamId)} · ${formatCrore(biggestSigning.amount)}`
          : 'N/A',
      },
      {
        icon:   '📈',
        label:  'Best Value Purchase',
        winner: bestValue.player ? bestValue.player.name : '—',
        detail: bestValue.player
          ? `${teamName(bestValue.teamId)} · Rating ${bestValue.player.rating} for ${formatCrore(bestValue.player.soldPrice || bestValue.player.basePrice)}`
          : 'N/A',
      },
      {
        icon:   '🎯',
        label:  'Most Balanced Squad',
        winner: balanced.ts ? getTeamById(balanced.ts.id)?.abbr || '—' : '—',
        detail: balanced.ts
          ? (() => {
              const s = getSquadStats(balanced.ts);
              return `${s.batsmen}B · ${s.bowlers}Bwl · ${s.allRounders}AR · ${s.keepers}WK`;
            })()
          : 'N/A',
      },
    ];
  }

  /* ── Leaderboard ─────────────────────────────────── */

  function _renderLeaderboard(teamStates, playerTeamId) {
    const table = document.getElementById('results-table');
    if (!table) return;

    // Sort by squad avg rating desc
    const sorted = Object.values(teamStates).sort((a, b) => {
      const aAvg = getSquadStats(a).avgRating || 0;
      const bAvg = getSquadStats(b).avgRating || 0;
      return bAvg - aAvg;
    });

    table.innerHTML = sorted.map((ts, idx) => {
      const rank    = idx + 1;
      const team    = getTeamById(ts.id);
      const stats   = getSquadStats(ts);
      const isPlayer = ts.id === playerTeamId;

      const rankClass =
        rank === 1 ? 'gold' :
        rank === 2 ? 'silver' :
        rank === 3 ? 'bronze' : '';

      /* Composition mini-bar widths */
      const total = stats.batsmen + stats.bowlers + stats.allRounders + stats.keepers || 1;
      const batW  = Math.round((stats.batsmen     / total) * 100);
      const bowW  = Math.round((stats.bowlers      / total) * 100);
      const allW  = Math.round((stats.allRounders  / total) * 100);
      const wkW   = Math.round((stats.keepers      / total) * 100);

      return `
        <div class="results-row${isPlayer ? ' is-player' : ''}" style="--i:${idx}">
          <div class="results-rank ${rankClass}">#${rank}</div>

          <div class="results-team-info">
            <div class="results-team-logo" style="font-size:16px">${team?.emoji || '🏏'}</div>
            <div class="results-team-name" style="color:${team?.color || 'inherit'}">${team?.abbr || ts.abbr}</div>
          </div>

          <div class="results-col">
            <span class="results-col-label">Composition</span>
            <div class="squad-composition-bar" title="${stats.batsmen}B ${stats.bowlers}Bwl ${stats.allRounders}AR ${stats.keepers}WK">
              <div class="composition-segment bat"  style="width:${batW}%"></div>
              <div class="composition-segment bowl" style="width:${bowW}%"></div>
              <div class="composition-segment all"  style="width:${allW}%"></div>
              <div class="composition-segment wk"   style="width:${wkW}%"></div>
            </div>
          </div>

          <div class="results-col">
            <span class="results-col-label">Players</span>
            <span class="results-col-value">${stats.count}</span>
          </div>

          <div class="results-col">
            <span class="results-col-label">Avg Rating</span>
            <span class="results-col-value gold">${stats.avgRating || '—'}</span>
          </div>

          <div class="results-col">
            <span class="results-col-label">Purse Left</span>
            <span class="results-col-value">${formatCrore(ts.remainingPurse)}</span>
          </div>

          <div class="results-col">
            <span class="results-col-label">Overseas</span>
            <span class="results-col-value">${stats.overseas}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ── Public API ─────────────────────────────────── */
  return { render };

})();