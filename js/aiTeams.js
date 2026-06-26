/* ================================================
   IPL AUCTION WARS — js/aiTeams.js
   AI franchise strategies and bid-decision engine.
   Each of the 9 AI teams uses a distinct strategy.
   ================================================ */

'use strict';

/* ── Strategy Definitions ────────────────────────── */

const AI_STRATEGIES = {
  /** 1. Aggressive Bidder — bids hard on almost everyone */
  AGGRESSIVE: {
    id:          'AGGRESSIVE',
    label:       'Aggressive Bidder',
    description: 'Goes hard on high-value targets regardless of cost.',
    bidProbabilityBase:  0.80,
    maxOverbidFactor:    1.80,
    budgetReserveFactor: 0.05,
    preferredRoles:      ['BAT', 'ALL', 'WK', 'BOWL'],
    ratingThreshold:     65,
    aggressionVsLeader:  1.20,  // multiplier when trying to outbid
  },
  /** 2. Budget Saver — preserves purse, seeks value */
  BUDGET_SAVER: {
    id:          'BUDGET_SAVER',
    label:       'Budget Saver',
    description: 'Conserves purse; targets late-round bargains.',
    bidProbabilityBase:  0.45,
    maxOverbidFactor:    1.05,
    budgetReserveFactor: 0.30,
    preferredRoles:      ['BAT', 'BOWL', 'ALL', 'WK'],
    ratingThreshold:     75,
    aggressionVsLeader:  0.90,
  },
  /** 3. Star Hunter — only wants marquee / high-rated players */
  STAR_HUNTER: {
    id:          'STAR_HUNTER',
    label:       'Star Hunter',
    description: 'Targets only the best — ignores everyone else.',
    bidProbabilityBase:  0.35,
    maxOverbidFactor:    2.20,
    budgetReserveFactor: 0.10,
    preferredRoles:      ['BAT', 'ALL', 'WK', 'BOWL'],
    ratingThreshold:     88,
    aggressionVsLeader:  1.40,
  },
  /** 4. Youth Scout — prioritises young / uncapped players */
  YOUTH_SCOUT: {
    id:          'YOUTH_SCOUT',
    label:       'Youth Scout',
    description: 'Builds around young, affordable, high-potential players.',
    bidProbabilityBase:  0.55,
    maxOverbidFactor:    1.30,
    budgetReserveFactor: 0.15,
    preferredRoles:      ['BAT', 'BOWL', 'ALL', 'WK'],
    preferredTypes:      ['YOUNG', 'UNCAPPED'],
    ratingThreshold:     68,
    aggressionVsLeader:  1.10,
  },
  /** 5. Balanced Builder — aims for a well-rounded squad */
  BALANCED: {
    id:          'BALANCED',
    label:       'Balanced Builder',
    description: 'Methodically fills every role slot evenly.',
    bidProbabilityBase:  0.60,
    maxOverbidFactor:    1.25,
    budgetReserveFactor: 0.12,
    preferredRoles:      ['BAT', 'BOWL', 'ALL', 'WK'],
    ratingThreshold:     72,
    aggressionVsLeader:  1.00,
  },
  /** 6. Bowling Specialist — wants wicket-taking options */
  BOWLING_SPECIALIST: {
    id:          'BOWLING_SPECIALIST',
    label:       'Bowling Specialist',
    description: 'Stacks the squad with elite bowlers.',
    bidProbabilityBase:  0.70,
    maxOverbidFactor:    1.60,
    budgetReserveFactor: 0.08,
    preferredRoles:      ['BOWL', 'ALL'],
    ratingThreshold:     70,
    aggressionVsLeader:  1.25,
  },
  /** 7. Batting Specialist — stacks the batting order */
  BATTING_SPECIALIST: {
    id:          'BATTING_SPECIALIST',
    label:       'Batting Specialist',
    description: 'Loads up on the best batsmen in the pool.',
    bidProbabilityBase:  0.70,
    maxOverbidFactor:    1.60,
    budgetReserveFactor: 0.08,
    preferredRoles:      ['BAT', 'WK'],
    ratingThreshold:     70,
    aggressionVsLeader:  1.25,
  },
  /** 8. All-Rounder Collector — loves versatile players */
  AR_COLLECTOR: {
    id:          'AR_COLLECTOR',
    label:       'All-Rounder Collector',
    description: 'Prioritises all-rounders and multi-role players.',
    bidProbabilityBase:  0.65,
    maxOverbidFactor:    1.50,
    budgetReserveFactor: 0.10,
    preferredRoles:      ['ALL'],
    secondaryRoles:      ['BAT', 'BOWL'],
    ratingThreshold:     72,
    aggressionVsLeader:  1.15,
  },
  /** 9. Value Buyer — targets undervalued, underrated players */
  VALUE_BUYER: {
    id:          'VALUE_BUYER',
    label:       'Value Buyer',
    description: 'Snaps up overlooked players before prices rise.',
    bidProbabilityBase:  0.65,
    maxOverbidFactor:    1.10,
    budgetReserveFactor: 0.18,
    preferredRoles:      ['BAT', 'BOWL', 'ALL', 'WK'],
    ratingThreshold:     70,
    aggressionVsLeader:  0.95,
    maxBaseMultiple:     1.5,  // never bids > 1.5x base price
  },
};

/* Strategy assignment: one per AI team (9 total) */
const STRATEGY_ROSTER = [
  AI_STRATEGIES.AGGRESSIVE,
  AI_STRATEGIES.BUDGET_SAVER,
  AI_STRATEGIES.STAR_HUNTER,
  AI_STRATEGIES.YOUTH_SCOUT,
  AI_STRATEGIES.BALANCED,
  AI_STRATEGIES.BOWLING_SPECIALIST,
  AI_STRATEGIES.BATTING_SPECIALIST,
  AI_STRATEGIES.AR_COLLECTOR,
  AI_STRATEGIES.VALUE_BUYER,
];

/* ── AI Engine ───────────────────────────────────── */

const AIEngine = (() => {

  /** Map of teamId → strategy object, set at auction start */
  let _teamStrategies = {};

  /**
   * Assign strategies to the 9 AI teams (all teams except the player's).
   * @param {string[]} aiTeamIds
   */
  function assignStrategies(aiTeamIds) {
    const shuffled = shuffleArray([...STRATEGY_ROSTER]);
    _teamStrategies = {};
    aiTeamIds.forEach((id, i) => {
      _teamStrategies[id] = shuffled[i % shuffled.length];
    });
  }

  /**
   * Get strategy label for a team (used in commentary / UI).
   */
  function getStrategyLabel(teamId) {
    return _teamStrategies[teamId]
      ? _teamStrategies[teamId].label
      : 'Unknown';
  }

  /* ── Core Decision: should this AI bid? ─────────── */

  /**
   * Decide whether an AI team should place the next bid.
   *
   * @param {string} teamId         - AI team being evaluated
   * @param {object} teamState      - runtime state (purse, squad, etc.)
   * @param {object} player         - current player being auctioned
   * @param {number} currentBid     - current highest bid (Crore)
   * @param {string} currentLeader  - teamId of current highest bidder
   * @param {number} minNextBid     - minimum bid required to top current
   * @param {string} difficulty     - 'easy' | 'medium' | 'hard'
   * @returns {{ bid: boolean, amount: number }}
   */
  function decide(teamId, teamState, player, currentBid, currentLeader, minNextBid, difficulty) {

    const strategy = _teamStrategies[teamId];
    if (!strategy) return { bid: false, amount: 0 };

    /* ── 1. Hard limits ─────────────────────────── */

    // Already leading — don't outbid yourself
    if (currentLeader === teamId) return { bid: false, amount: 0 };

    // Squad full
    if (teamState.squad.length >= RUNTIME_CONFIG.maxSquadSize) return { bid: false, amount: 0 };

    // Not enough purse for the next bid
    if (teamState.remainingPurse < minNextBid) return { bid: false, amount: 0 };

    // Overseas limit
    if (player.country !== 'India') {
      const currentOverseas = teamState.squad.filter(p => p.country !== 'India').length;
      if (currentOverseas >= CONFIG.OVERSEAS_LIMIT) return { bid: false, amount: 0 };
    }

    /* ── 2. Budget reserve check ────────────────── */
    const diff     = CONFIG.DIFFICULTY[difficulty] || CONFIG.DIFFICULTY.medium;
    const reserve  = teamState.remainingPurse * strategy.budgetReserveFactor;
    if (teamState.remainingPurse - minNextBid < reserve * diff.budget) {
      // Low on purse — only bid if squad is critically short
      const squadShortfall = RUNTIME_CONFIG.maxSquadSize - teamState.squad.length;
      if (squadShortfall > 5) {
        // Lots of spots to fill — still bid
      } else {
        return { bid: false, amount: 0 };
      }
    }

    /* ── 3. Player interest score ───────────────── */
    const interest = _scoreInterest(strategy, teamState, player, currentBid, diff);

    // Roll against bid probability * interest factor
    const rollThreshold = strategy.bidProbabilityBase * interest * diff.aggression;
    if (Math.random() > clamp(rollThreshold, 0.05, 0.95)) {
      return { bid: false, amount: 0 };
    }

    /* ── 4. Maximum willingness to pay ─────────── */
    const playerValue  = _estimateValue(player);
    let   maxWilling   = playerValue * strategy.maxOverbidFactor * diff.aggression;

    // Value buyer: cap at base price × multiplier
    if (strategy.maxBaseMultiple) {
      maxWilling = Math.min(maxWilling, player.basePrice * strategy.maxBaseMultiple);
    }

    // Don't exceed available purse (keep a small sliver)
    maxWilling = Math.min(maxWilling, teamState.remainingPurse - 0.20);

    if (minNextBid > maxWilling) return { bid: false, amount: 0 };

    /* ── 5. Determine bid amount ─────────────────── */
    // Usually just meets the minimum; sometimes escalates
    let bidAmount = minNextBid;
    const escalateRoll = Math.random();
    if (escalateRoll < 0.25 && minNextBid + 0.50 <= maxWilling) {
      bidAmount = roundBid(minNextBid + 0.50);
    } else if (escalateRoll < 0.10 && minNextBid + 1.00 <= maxWilling) {
      bidAmount = roundBid(minNextBid + 1.00);
    }

    return { bid: true, amount: bidAmount };
  }

  /* ── Helpers ─────────────────────────────────────── */

  /**
   * Score how interested a strategy is in this specific player (0–2).
   */
  function _scoreInterest(strategy, teamState, player, currentBid, diff) {
    let score = 1.0;

    // Role match
    const preferredRoles = strategy.preferredRoles || [];
    if (preferredRoles.includes(player.role)) {
      score *= 1.35;
    } else if (strategy.secondaryRoles && strategy.secondaryRoles.includes(player.role)) {
      score *= 1.10;
    } else {
      // Not a preferred role — much less interested
      score *= 0.50;
    }

    // Rating gate
    if (player.rating < strategy.ratingThreshold) {
      score *= 0.30;
    } else {
      // Extra interest for high-rated players
      score *= 1 + (player.rating - strategy.ratingThreshold) / 100;
    }

    // Type preference (Youth Scout)
    if (strategy.preferredTypes && strategy.preferredTypes.includes(player.type)) {
      score *= 1.50;
    }

    // Marquee premium (Star Hunter loves marquee)
    if (player.isMarquee && strategy.id === 'STAR_HUNTER') score *= 1.60;

    // Squad need: if team desperately needs this role, ramp up interest
    const roleCount = _countRole(teamState.squad, player.role);
    if (roleCount === 0) score *= 1.40;          // desperately needs this role
    if (roleCount >= 5) score *= 0.60;            // already stacked

    // Form factor
    score *= 0.80 + (player.form / 5) * 0.40;

    return clamp(score, 0.05, 2.0);
  }

  /**
   * Estimate a player's "fair market value" in Crore.
   * Used as the anchor for max willingness to pay.
   */
  function _estimateValue(player) {
    // Base: rating curve — rating 60=0.2Cr, 99=20Cr
    const ratingValue = Math.pow((player.rating - 60) / 39, 2) * 18 + player.basePrice;

    // Form modifier
    const formMod = 0.80 + (player.form / 5) * 0.40;

    // Type modifier
    const typeMods = {
      MARQUEE:       1.60,
      INTERNATIONAL: 1.20,
      DOMESTIC:      1.00,
      YOUNG:         1.10,
      UNCAPPED:      0.85,
    };
    const typeMod = typeMods[player.type] || 1.00;

    return roundBid(ratingValue * formMod * typeMod);
  }

  /**
   * Count players of a given role in a squad.
   */
  function _countRole(squad, role) {
    return squad.filter(p => p.role === role).length;
  }

  /* ── Think time ─────────────────────────────────── */

  /**
   * How long (ms) this AI team should "think" before bidding.
   * More aggressive teams decide faster.
   */
  function getThinkTime(teamId) {
    const strategy = _teamStrategies[teamId];
    const base     = strategy && strategy.id === 'AGGRESSIVE'
      ? CONFIG.AI_THINK_TIME_MIN
      : CONFIG.AI_THINK_TIME_MIN + Math.random() * (CONFIG.AI_THINK_TIME_MAX - CONFIG.AI_THINK_TIME_MIN);
    return Math.round(base);
  }

  /* ── Public API ─────────────────────────────────── */
  return {
    assignStrategies,
    getStrategyLabel,
    decide,
    getThinkTime,
  };

})();