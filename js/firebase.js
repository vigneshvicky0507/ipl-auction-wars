/* ================================================
   IPL AUCTION WARS — js/firebase.js
   Firebase initialisation and all Firestore
   operations for multiplayer rooms.
   ================================================ */

'use strict';

const FirebaseService = (() => {

  let _db   = null;
  let _auth = null;
  let _unsubscribers = [];   // active Firestore listeners

  /* ── Init ───────────────────────────────────────── */

  /**
   * Initialise Firebase.  Called once from app.js.
   * If the config is the placeholder, Firebase is
   * silently disabled so the game still works offline.
   */
  function init() {
    if (CONFIG.FIREBASE.apiKey === 'YOUR_API_KEY') {
      console.info('[Firebase] No real config found — multiplayer disabled.');
      return;
    }

    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(CONFIG.FIREBASE);
      }
      _db   = firebase.firestore();
      _auth = firebase.auth();
      console.info('[Firebase] Initialised successfully.');
    } catch (err) {
      console.warn('[Firebase] Init error:', err.message);
    }
  }

  function isReady() {
    return _db !== null;
  }

  /* ── Auth ───────────────────────────────────────── */

  /**
   * Sign in anonymously.  Returns the user object.
   */
  async function signInAnon() {
    if (!_auth) return null;
    try {
      const cred = await _auth.signInAnonymously();
      return cred.user;
    } catch (err) {
      console.warn('[Firebase] signInAnon error:', err.message);
      return null;
    }
  }

  function currentUser() {
    return _auth ? _auth.currentUser : null;
  }

  /* ── Room Management ────────────────────────────── */

  /**
   * Create a new multiplayer room in Firestore.
   * @param {string} hostName   display name of host
   * @param {string} hostTeamId team chosen by host
   * @param {object} settings   auction settings
   * @returns {string|null}     room code, or null on failure
   */
  async function createRoom(hostName, hostTeamId, settings) {
    if (!isReady()) {
      showToast('Multiplayer unavailable — Firebase not configured.', 'error');
      return null;
    }

    const user = await signInAnon();
    if (!user) return null;

    const code = generateRoomCode(CONFIG.ROOM_CODE_LENGTH);
    const expiresAt = Date.now() + CONFIG.ROOM_EXPIRY_HOURS * 3600 * 1000;

    const roomData = {
      code,
      hostUid:   user.uid,
      hostName,
      createdAt: Date.now(),
      expiresAt,
      status:    'lobby',        // lobby | auction | finished
      settings,
      players: {
        [user.uid]: {
          uid:    user.uid,
          name:   hostName,
          teamId: hostTeamId,
          isHost: true,
          ready:  true,
        }
      },
      auctionState: null,
      currentBid:   null,
    };

    try {
      await _db
        .collection(CONFIG.FIREBASE_ROOM_COLLECTION)
        .doc(code)
        .set(roomData);
      return code;
    } catch (err) {
      console.error('[Firebase] createRoom error:', err.message);
      showToast('Could not create room. Check your connection.', 'error');
      return null;
    }
  }

  /**
   * Join an existing room.
   * @param {string} code       room code
   * @param {string} playerName display name
   * @param {string} teamId     chosen team
   * @returns {object|null}     room data or null
   */
  async function joinRoom(code, playerName, teamId) {
    if (!isReady()) {
      showToast('Multiplayer unavailable — Firebase not configured.', 'error');
      return null;
    }

    const user = await signInAnon();
    if (!user) return null;

    const ref = _db.collection(CONFIG.FIREBASE_ROOM_COLLECTION).doc(code.toUpperCase());

    try {
      const snap = await ref.get();
      if (!snap.exists) {
        showToast('Room not found. Check the code and try again.', 'error');
        return null;
      }

      const room = snap.data();

      if (room.status !== 'lobby') {
        showToast('This auction has already started.', 'error');
        return null;
      }

      const playerCount = Object.keys(room.players).length;
      if (playerCount >= CONFIG.FIREBASE_MAX_PLAYERS) {
        showToast('Room is full.', 'error');
        return null;
      }

      // Check team not taken
      const takenTeams = Object.values(room.players).map(p => p.teamId);
      if (takenTeams.includes(teamId)) {
        showToast('That team is already taken. Choose another.', 'error');
        return null;
      }

      await ref.update({
        [`players.${user.uid}`]: {
          uid:    user.uid,
          name:   playerName,
          teamId,
          isHost: false,
          ready:  true,
        }
      });

      return { code, ...room };
    } catch (err) {
      console.error('[Firebase] joinRoom error:', err.message);
      showToast('Could not join room. Check your connection.', 'error');
      return null;
    }
  }

  /**
   * Subscribe to room changes.  Calls callback with latest room data.
   * @param {string}   code
   * @param {Function} callback  fn(roomData)
   */
  function subscribeToRoom(code, callback) {
    if (!isReady()) return;

    const ref = _db.collection(CONFIG.FIREBASE_ROOM_COLLECTION).doc(code);
    const unsub = ref.onSnapshot(snap => {
      if (snap.exists) callback(snap.data());
    }, err => {
      console.warn('[Firebase] subscribeToRoom error:', err.message);
    });

    _unsubscribers.push(unsub);
  }

  /**
   * Push updated auction state to Firestore (host only).
   * @param {string} code
   * @param {object} auctionState
   */
  async function pushAuctionState(code, auctionState) {
    if (!isReady()) return;
    try {
      await _db
        .collection(CONFIG.FIREBASE_ROOM_COLLECTION)
        .doc(code)
        .update({ auctionState });
    } catch (err) {
      console.warn('[Firebase] pushAuctionState error:', err.message);
    }
  }

  /**
   * Record a bid from a player.
   * @param {string} code
   * @param {string} teamId
   * @param {number} amount
   */
  async function recordBid(code, teamId, amount) {
    if (!isReady()) return;
    try {
      await _db
        .collection(CONFIG.FIREBASE_ROOM_COLLECTION)
        .doc(code)
        .update({
          currentBid: {
            teamId,
            amount,
            timestamp: Date.now(),
          }
        });
    } catch (err) {
      console.warn('[Firebase] recordBid error:', err.message);
    }
  }

  /**
   * Update room status.
   * @param {string} code
   * @param {'lobby'|'auction'|'finished'} status
   */
  async function setRoomStatus(code, status) {
    if (!isReady()) return;
    try {
      await _db
        .collection(CONFIG.FIREBASE_ROOM_COLLECTION)
        .doc(code)
        .update({ status });
    } catch (err) {
      console.warn('[Firebase] setRoomStatus error:', err.message);
    }
  }

  /* ── Cleanup ────────────────────────────────────── */

  /**
   * Unsubscribe all active Firestore listeners.
   */
  function detachAll() {
    _unsubscribers.forEach(fn => fn());
    _unsubscribers = [];
  }

  /* ── Public API ─────────────────────────────────── */
  return {
    init,
    isReady,
    signInAnon,
    currentUser,
    createRoom,
    joinRoom,
    subscribeToRoom,
    pushAuctionState,
    recordBid,
    setRoomStatus,
    detachAll,
  };

})();