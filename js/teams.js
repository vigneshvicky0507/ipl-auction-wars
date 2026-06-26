/* ================================================
   IPL AUCTION WARS — js/teams.js
   IPL team definitions, rendering, and state management.
   ================================================ */

'use strict';

/* ── Team Definitions ───────────────────────────── */
const IPL_TEAMS = [
  {
    id:        'csk',
    abbr:      'CSK',
    name:      'Chennai Super Kings',
    city:      'Chennai',
    emoji:     '🦁',
    color:     '#f5a623',
    colorDark: '#8b5e0a',
    gradient:  'linear-gradient(135deg, #f5a623 0%, #8b5e0a 100%)',
    cssColor:  'rgba(245,166,35,0.08)',
    homeGround:'M.A. Chidambaram Stadium',
    owner:     'Chennai Super Kings Cricket Ltd',
    titles:    5,
  },
  {
    id:        'mi',
    abbr:      'MI',
    name:      'Mumbai Indians',
    city:      'Mumbai',
    emoji:     '🔵',
    color:     '#004c93',
    colorDark: '#001f3f',
    gradient:  'linear-gradient(135deg, #005baf 0%, #001f3f 100%)',
    cssColor:  'rgba(0,91,175,0.08)',
    homeGround:'Wankhede Stadium',
    owner:     'Reliance Industries',
    titles:    5,
  },
  {
    id:        'rcb',
    abbr:      'RCB',
    name:      'Royal Challengers Bengaluru',
    city:      'Bengaluru',
    emoji:     '❤️‍🔥',
    color:     '#ec1c24',
    colorDark: '#8b0000',
    gradient:  'linear-gradient(135deg, #ec1c24 0%, #8b0000 100%)',
    cssColor:  'rgba(236,28,36,0.08)',
    homeGround:'M. Chinnaswamy Stadium',
    owner:     'United Spirits (Diageo)',
    titles:    0,
  },
  {
    id:        'kkr',
    abbr:      'KKR',
    name:      'Kolkata Knight Riders',
    city:      'Kolkata',
    emoji:     '🟣',
    color:     '#3a225d',
    colorDark: '#1e0f36',
    gradient:  'linear-gradient(135deg, #5c2d91 0%, #1e0f36 100%)',
    cssColor:  'rgba(92,45,145,0.08)',
    homeGround:'Eden Gardens',
    owner:     'Red Chillies Entertainment',
    titles:    3,
  },
  {
    id:        'srh',
    abbr:      'SRH',
    name:      'Sunrisers Hyderabad',
    city:      'Hyderabad',
    emoji:     '🌅',
    color:     '#f26522',
    colorDark: '#9e3d00',
    gradient:  'linear-gradient(135deg, #f26522 0%, #9e3d00 100%)',
    cssColor:  'rgba(242,101,34,0.08)',
    homeGround:'Rajiv Gandhi International Stadium',
    owner:     'SunTV Network',
    titles:    2,
  },
  {
    id:        'rr',
    abbr:      'RR',
    name:      'Rajasthan Royals',
    city:      'Jaipur',
    emoji:     '💗',
    color:     '#e91e8c',
    colorDark: '#880044',
    gradient:  'linear-gradient(135deg, #e91e8c 0%, #880044 100%)',
    cssColor:  'rgba(233,30,140,0.08)',
    homeGround:'Sawai Mansingh Stadium',
    owner:     'Emerging Media',
    titles:    2,
  },
  {
    id:        'dc',
    abbr:      'DC',
    name:      'Delhi Capitals',
    city:      'Delhi',
    emoji:     '🔷',
    color:     '#0076bd',
    colorDark: '#004070',
    gradient:  'linear-gradient(135deg, #ef2b36 0%, #0076bd 100%)',
    cssColor:  'rgba(0,118,189,0.08)',
    homeGround:'Arun Jaitley Stadium',
    owner:     'GMR Group / JSW Group',
    titles:    0,
  },
  {
    id:        'pbks',
    abbr:      'PBKS',
    name:      'Punjab Kings',
    city:      'Mohali',
    emoji:     '🦁',
    color:     '#ed1b24',
    colorDark: '#780000',
    gradient:  'linear-gradient(135deg, #ed1b24 0%, #780000 100%)',
    cssColor:  'rgba(237,27,36,0.08)',
    homeGround:'PCA IS Bindra Stadium',
    owner:     'Preity Zinta / Others',
    titles:    0,
  },
  {
    id:        'lsg',
    abbr:      'LSG',
    name:      'Lucknow Super Giants',
    city:      'Lucknow',
    emoji:     '🐘',
    color:     '#1c72b8',
    colorDark: '#0a3660',
    gradient:  'linear-gradient(135deg, #1c72b8 0%, #0a3660 100%)',
    cssColor:  'rgba(28,114,184,0.08)',
    homeGround:'BRSABV Ekana Cricket Stadium',
    owner:     'RPSG Group',
    titles:    0,
  },
  {
    id:        'gt',
    abbr:      'GT',
    name:      'Gujarat Titans',
    city:      'Ahmedabad',
    emoji:     '⚡',
    color:     '#1c3456',
    colorDark: '#0a1a30',
    gradient:  'linear-gradient(135deg, #1c3456 0%, #c8a84b 100%)',
    cssColor:  'rgba(200,168,75,0.08)',
    homeGround:'Narendra Modi Stadium',
    owner:     'CVC Capital Partners',
    titles:    2,
  },
];

/* ── Team State ─────────────────────────────────── */
/**
 * Initialise the runtime state for all teams.
 * Purse and squads are reset at auction start.
 * @param {number} purse - starting purse in Crore
 * @returns {object} keyed by team id
 */
function initTeamStates(purse) {
  const states = {};
  IPL_TEAMS.forEach(team => {
    states[team.id] = {
      id:                team.id,
      abbr:              team.abbr,
      name:              team.name,
      emoji:             team.emoji,
      color:             team.color,
      remainingPurse:    purse,
      squad:             [],    // array of player objects
      passedCurrentBid:  false, // has this team passed in current auction?
      totalSpent:        0,
    };
  });
  return states;
}

/**
 * Get a team definition by its id.
 * @param {string} id
 * @returns {object}
 */
function getTeamById(id) {
  return IPL_TEAMS.find(t => t.id === id) || null;
}

/* ── Render: Team Selection Grid ────────────────── */
/**
 * Render all 10 teams into the team selection grid.
 */
function renderTeamGrid() {
  const grid = document.getElementById('team-grid');
  if (!grid) return;

  grid.innerHTML = IPL_TEAMS.map(team => `
    <div
      class="team-card"
      data-team-id="${team.id}"
      style="--team-color:${team.cssColor}"
      role="button"
      tabindex="0"
      aria-label="Select ${team.name}"
    >
      <div class="team-selected-badge" aria-hidden="true">✓</div>
      <div class="team-card-logo" style="border-color:${team.color}22">
        ${team.emoji}
      </div>
      <div class="team-card-name" style="color:${team.color}">${team.abbr}</div>
      <div class="team-card-full">${team.name}</div>
      <div class="team-card-city">📍 ${team.city}</div>
    </div>
  `).join('');

  /* Attach click + keyboard events */
  grid.querySelectorAll('.team-card').forEach(card => {
    const select = () => selectTeam(card.dataset.teamId);
    card.addEventListener('click', select);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
    });
  });
}

/* ── Team Selection Logic ───────────────────────── */
let _selectedTeamId = null;

function selectTeam(teamId) {
  _selectedTeamId = teamId;

  /* Update visual selection */
  document.querySelectorAll('.team-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.teamId === teamId);
  });

  /* Enable confirm button */
  const btn = document.getElementById('btn-confirm-team');
  if (btn) btn.disabled = false;

  /* Announce selection */
  const team = getTeamById(teamId);
  if (team && typeof showToast === 'function') {
    showToast(`${team.abbr} selected!`, 'gold');
  }
}

function getSelectedTeamId() {
  return _selectedTeamId;
}

/* ── Render: SP Setup Preview ───────────────────── */
function renderSetupTeamPreview(teamId) {
  const wrap = document.getElementById('setup-team-preview');
  if (!wrap) return;

  const team = getTeamById(teamId);
  if (!team) return;

  wrap.innerHTML = `
    <div class="setup-team-logo" style="border-color:${team.color}44;font-size:22px">
      ${team.emoji}
    </div>
    <div class="setup-team-info">
      <div class="setup-team-name" style="color:${team.color}">${team.abbr}</div>
      <div class="setup-team-full">${team.name}</div>
    </div>
  `;
}

/* ── Render: Purse Sidebar ───────────────────────── */
/**
 * Render or update the team purse list in the auction sidebar.
 * @param {object} teamStates - runtime team states keyed by id
 * @param {string} playerTeamId - the human player's team
 * @param {string} currentBidderId - team currently winning
 * @param {Set}    passedTeams - set of team ids that have passed
 */
function renderTeamPurseSidebar(teamStates, playerTeamId, currentBidderId, passedTeams = new Set()) {
  const list = document.getElementById('team-purse-list');
  if (!list) return;

  /* Sort: player's team first, then by purse desc */
  const sorted = Object.values(teamStates).sort((a, b) => {
    if (a.id === playerTeamId) return -1;
    if (b.id === playerTeamId) return 1;
    return b.remainingPurse - a.remainingPurse;
  });

  list.innerHTML = sorted.map(ts => {
    const isPlayer  = ts.id === playerTeamId;
    const isBidding = ts.id === currentBidderId;
    const isPassed  = passedTeams.has(ts.id);

    let classes = 'team-purse-item';
    if (isPlayer)  classes += ' is-player-team';
    if (isBidding) classes += ' currently-bidding';
    if (isPassed)  classes += ' passed';

    return `
      <div class="${classes}" data-team-id="${ts.id}">
        <div class="team-purse-logo">${ts.emoji}</div>
        <div class="team-purse-name">${ts.abbr}</div>
        <div class="team-purse-squad-count">${ts.squad.length}👤</div>
        <div class="team-purse-amount">₹${ts.remainingPurse.toFixed(1)}Cr</div>
      </div>
    `;
  }).join('');
}

/* ── Squad helpers ───────────────────────────────── */

/**
 * Get squad stats for a team.
 * @param {object} teamState
 * @returns {object}
 */
function getSquadStats(teamState) {
  const squad = teamState.squad;
  if (!squad.length) return {
    count: 0, avgRating: 0, totalSpent: 0,
    batsmen: 0, bowlers: 0, allRounders: 0, keepers: 0,
    overseas: 0, domestic: 0,
  };

  const stats = {
    count:       squad.length,
    totalSpent:  teamState.totalSpent,
    batsmen:     squad.filter(p => p.role === 'BAT').length,
    bowlers:     squad.filter(p => p.role === 'BOWL').length,
    allRounders: squad.filter(p => p.role === 'ALL').length,
    keepers:     squad.filter(p => p.role === 'WK').length,
    overseas:    squad.filter(p => p.country !== 'India').length,
    domestic:    squad.filter(p => p.country === 'India').length,
    avgRating:   Math.round(squad.reduce((s, p) => s + p.rating, 0) / squad.length),
  };
  return stats;
}

/**
 * Check if a team can still bid (purse & squad limits).
 * @param {object} teamState
 * @param {number} bidAmount - current bid in Crore
 * @param {object} player - player being auctioned
 * @returns {boolean}
 */
function canTeamBid(teamState, bidAmount, player) {
  /* Must have enough purse */
  if (teamState.remainingPurse < bidAmount) return false;

  /* Must have squad space */
  if (teamState.squad.length >= RUNTIME_CONFIG.maxSquadSize) return false;

  /* Check overseas limit */
  if (player.country !== 'India') {
    const currentOverseas = teamState.squad.filter(p => p.country !== 'India').length;
    if (currentOverseas >= CONFIG.OVERSEAS_LIMIT) return false;
  }

  return true;
}

/* ── Export for other modules ────────────────────── */
// (accessed globally as IPL_TEAMS, initTeamStates, etc.)