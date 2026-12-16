"use strict";

const crypto = require("crypto");
const { normalizeNicknameKey, validateNickname } = require("./arabic");
const {
  STATES,
  VALID_ROUNDS,
  VALID_DRAW_TIMES,
  VALID_CATEGORIES,
  GameStateMachine,
} = require("./game");

const MAX_PLAYERS = 3;
const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

class RoomManager {
  constructor(callbacks, options = {}) {
    this.rooms = new Map(); // roomCode -> Room
    this.socketIndex = new Map(); // socketId -> { roomCode, playerId }
    this.cb = callbacks;
    this.reconnectSec = options.reconnectSec ?? 60;
    this.timerOverrides = options.timerOverrides || {};
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 100; attempt++) {
      let code = "";
      for (let i = 0; i < 4; i++) {
        code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, 5);
  }

  generateId() {
    return crypto.randomBytes(8).toString("hex");
  }

  generateToken() {
    return crypto.randomBytes(16).toString("hex");
  }

  sanitizeAvatar(avatar) {
    const idx = Number(avatar);
    if (!Number.isInteger(idx) || idx < 0 || idx > 8) return 0;
    return idx;
  }

  createRoom(socketId, { nickname, avatar }) {
    // Ensure socket isn't already in another room
    if (this.socketIndex.has(socketId)) {
      this.leaveRoom(socketId);
    }

    const nameCheck = validateNickname(nickname);
    if (!nameCheck.valid) return { ok: false, error: nameCheck.error };

    const code = this.generateRoomCode();
    const player = {
      id: this.generateId(),
      token: this.generateToken(),
      socketId,
      nickname: nameCheck.nickname,
      nicknameKey: normalizeNicknameKey(nameCheck.nickname),
      avatar: this.sanitizeAvatar(avatar),
      ready: false,
      connected: true,
      score: 0,
      hasGuessed: false,
      reconnectTimer: null,
      stats: {
        correctGuesses: 0,
        fastestGuessSec: null,
        drawerPoints: 0,
        turnsDrawn: 0,
      },
    };

    const room = {
      code,
      hostId: player.id,
      players: [player],
      settings: {
        rounds: 3,
        drawTime: 60,
        category: "الكل",
      },
      createdAt: Date.now(),
      game: null,
    };

    room.game = new GameStateMachine(room, this.cb, this.timerOverrides);
    this.rooms.set(code, room);
    this.socketIndex.set(socketId, { roomCode: code, playerId: player.id });

    return { ok: true, room, player };
  }

  joinRoom(socketId, { roomCode, nickname, avatar }) {
    if (this.socketIndex.has(socketId)) {
      this.leaveRoom(socketId);
    }

    if (typeof roomCode !== "string" || !roomCode.trim()) {
      return { ok: false, error: "يرجى إدخال رمز الغرفة" };
    }
    const code = roomCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: "رمز الغرفة غير صحيح أو الغرفة غير موجودة" };
    }

    if (room.game.state !== STATES.LOBBY) {
      return { ok: false, error: "اللعبة بدأت بالفعل في هذه الغرفة" };
    }

    if (room.players.length >= MAX_PLAYERS) {
      return { ok: false, error: "الغرفة ممتلئة بالفعل (٣ لاعبين كحد أقصى)" };
    }

    const nameCheck = validateNickname(nickname);
    if (!nameCheck.valid) return { ok: false, error: nameCheck.error };

    const key = normalizeNicknameKey(nameCheck.nickname);
    if (room.players.some((p) => p.nicknameKey === key)) {
      return {
        ok: false,
        error: "هذا الاسم مستخدم بالفعل في الغرفة، اختر اسماً آخر",
      };
    }

    const player = {
      id: this.generateId(),
      token: this.generateToken(),
      socketId,
      nickname: nameCheck.nickname,
      nicknameKey: key,
      avatar: this.sanitizeAvatar(avatar),
      ready: false,
      connected: true,
      score: 0,
      hasGuessed: false,
      reconnectTimer: null,
      stats: {
        correctGuesses: 0,
        fastestGuessSec: null,
        drawerPoints: 0,
        turnsDrawn: 0,
      },
    };

    room.players.push(player);
    this.socketIndex.set(socketId, { roomCode: code, playerId: player.id });

    return { ok: true, room, player };
  }

  reconnectPlayer(socketId, { roomCode, token }) {
    if (typeof roomCode !== "string" || typeof token !== "string") {
      return { ok: false, error: "بيانات إعادة الاتصال غير صالحة" };
    }
    const code = roomCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: "الغرفة لم تعد موجودة" };
    }

    const player = room.players.find((p) => p.token === token);
    if (!player) {
      return { ok: false, error: "انتهت صلاحية الجلسة، يرجى الانضمام مجدداً" };
    }

    if (player.reconnectTimer) {
      clearTimeout(player.reconnectTimer);
      player.reconnectTimer = null;
    }

    if (player.socketId && player.socketId !== socketId) {
      this.socketIndex.delete(player.socketId);
    }

    player.socketId = socketId;
    player.connected = true;
    this.socketIndex.set(socketId, { roomCode: code, playerId: player.id });

    return { ok: true, room, player };
  }

  getContextBySocket(socketId) {
    const ref = this.socketIndex.get(socketId);
    if (!ref) return null;
    const room = this.rooms.get(ref.roomCode);
    if (!room) {
      this.socketIndex.delete(socketId);
      return null;
    }
    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) {
      this.socketIndex.delete(socketId);
      return null;
    }
    return { room, player };
  }

  updateSettings(socketId, settings) {
    const ctx = this.getContextBySocket(socketId);
    if (!ctx) return { ok: false, error: "أنت لست داخل غرفة" };
    const { room, player } = ctx;

    if (room.hostId !== player.id) {
      return { ok: false, error: "المضيف فقط يمكنه تعديل الإعدادات" };
    }
    if (room.game.state !== STATES.LOBBY) {
      return { ok: false, error: "لا يمكن تعديل الإعدادات أثناء اللعب" };
    }

    if (settings && typeof settings === "object") {
      if (VALID_ROUNDS.includes(Number(settings.rounds))) {
        room.settings.rounds = Number(settings.rounds);
      }
      if (VALID_DRAW_TIMES.includes(Number(settings.drawTime))) {
        room.settings.drawTime = Number(settings.drawTime);
      }
      if (typeof settings.category === "string" && VALID_CATEGORIES.includes(settings.category)) {
        room.settings.category = settings.category;
      }
    }

    return { ok: true, room };
  }

  setReady(socketId, ready) {
    const ctx = this.getContextBySocket(socketId);
    if (!ctx) return { ok: false, error: "أنت لست داخل غرفة" };
    const { room, player } = ctx;

    if (room.game.state !== STATES.LOBBY) {
      return { ok: false, error: "اللعبة بدأت بالفعل" };
    }

    player.ready = Boolean(ready);
    return { ok: true, room, player };
  }

  handleDisconnect(socketId) {
    const ctx = this.getContextBySocket(socketId);
    if (!ctx) return null;

    const { room, player } = ctx;
    this.socketIndex.delete(socketId);
    player.connected = false;
    player.socketId = null;

    // Notify room that player disconnected temporarily
    this.cb.onChat(
      room,
      {
        type: "system",
        text: `انقطع اتصال ${player.nickname}.. ننتظر عودته خلال ${this.reconnectSec} ثانية`,
        timestamp: Date.now(),
      },
      null
    );
    this.cb.onRoomState(room);

    // Start reconnect grace timer
    if (player.reconnectTimer) {
      clearTimeout(player.reconnectTimer);
    }

    player.reconnectTimer = setTimeout(() => {
      player.reconnectTimer = null;
      this._removePlayerPermanently(room, player.id, true);
    }, this.reconnectSec * 1000);

    return { room, player };
  }

  leaveRoom(socketId) {
    const ctx = this.getContextBySocket(socketId);
    if (!ctx) return null;
    const { room, player } = ctx;
    this.socketIndex.delete(socketId);
    if (player.reconnectTimer) {
      clearTimeout(player.reconnectTimer);
      player.reconnectTimer = null;
    }
    this._removePlayerPermanently(room, player.id, false);
    return { room, player };
  }

  _removePlayerPermanently(room, playerId, timedOut) {
    if (!this.rooms.has(room.code)) return;

    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;

    const [removed] = room.players.splice(idx, 1);
    if (removed.reconnectTimer) {
      clearTimeout(removed.reconnectTimer);
      removed.reconnectTimer = null;
    }

    // Empty room cleanup
    if (room.players.length === 0) {
      room.game.destroy();
      this.rooms.delete(room.code);
      return;
    }

    // Transfer host if needed
    if (room.hostId === removed.id) {
      const nextHost =
        room.players.find((p) => p.connected) || room.players[0];
      room.hostId = nextHost.id;
      this.cb.onChat(
        room,
        {
          type: "system",
          text: `أصبح ${nextHost.nickname} مضيف الغرفة الجديد`,
          timestamp: Date.now(),
        },
        null
      );
    }

    const leaveMsg = timedOut
      ? `لم يعد ${removed.nickname} في الوقت المحدد وتم إخراجه من الغرفة`
      : `غادر ${removed.nickname} الغرفة`;

    // If a game is in progress and we drop below 3 players, return gracefully to lobby
    if (room.game.state !== STATES.LOBBY && room.game.state !== STATES.GAME_OVER) {
      room.game.resetToLobby(
        `${leaveMsg}. تم العودة للردهة بانتظار اكتمال ٣ لاعبين`
      );
      return;
    }

    this.cb.onChat(
      room,
      {
        type: "system",
        text: leaveMsg,
        timestamp: Date.now(),
      },
      null
    );
    this.cb.onRoomState(room);
  }

  serializeRoomState(room, forPlayerId = null) {
    const isDrawer = forPlayerId && forPlayerId === room.game.currentDrawerId;
    return {
      code: room.code,
      hostId: room.hostId,
      state: room.game.state,
      settings: { ...room.settings },
      round: room.game.currentRound,
      totalRounds: room.settings.rounds,
      turnNumber: room.game.currentTurnIndex + 1,
      turnsPerRound: MAX_PLAYERS,
      currentDrawerId: room.game.currentDrawerId,
      timeLeft: room.game.timeLeft,
      hint:
        room.game.state === STATES.DRAWING
          ? room.game.getPublicHint()
          : null,
      // Secret word sent ONLY to the drawer while drawing
      secretWord:
        room.game.state === STATES.DRAWING && isDrawer
          ? room.game.secretWord
          : null,
      secretCategory:
        room.game.state === STATES.DRAWING ? room.game.secretCategory : null,
      players: room.players.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        ready: p.ready,
        connected: p.connected,
        score: p.score,
        hasGuessed: p.hasGuessed,
        isHost: p.id === room.hostId,
        isDrawer: p.id === room.game.currentDrawerId,
      })),
    };
  }

  destroyAll() {
    for (const room of this.rooms.values()) {
      for (const p of room.players) {
        if (p.reconnectTimer) clearTimeout(p.reconnectTimer);
      }
      room.game.destroy();
    }
    this.rooms.clear();
    this.socketIndex.clear();
  }
}

module.exports = {
  RoomManager,
  MAX_PLAYERS,
};
