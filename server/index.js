"use strict";

const http = require("http");
const path = require("path");
const express = require("express");
const { Server } = require("socket.io");
const { RoomManager } = require("./rooms");
const { STATES } = require("./game");

/**
 * Simple per-socket sliding-window rate limiter.
 */
class RateLimiter {
  constructor() {
    this.buckets = new Map(); // `${socketId}:${event}` -> number[]
  }

  allow(socketId, event, maxRequests, windowMs) {
    const key = `${socketId}:${event}`;
    const now = Date.now();
    const list = (this.buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxRequests) {
      this.buckets.set(key, list);
      return false;
    }
    list.push(now);
    this.buckets.set(key, list);
    return true;
  }

  clearSocket(socketId) {
    for (const key of this.buckets.keys()) {
      if (key.startsWith(`${socketId}:`)) {
        this.buckets.delete(key);
      }
    }
  }
}

function createAppServer(options = {}) {
  const app = express();
  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", rooms: roomManager.rooms.size });
  });

  const rateLimiter = new RateLimiter();

  const callbacks = {
    onRoomState(room) {
      for (const p of room.players) {
        if (p.connected && p.socketId) {
          io.to(p.socketId).emit(
            "roomState",
            roomManager.serializeRoomState(room, p.id)
          );
        }
      }
    },

    onWordOptions(room, drawerId, wordOptions, chooseSec) {
      const drawer = room.players.find((p) => p.id === drawerId);
      if (drawer && drawer.connected && drawer.socketId) {
        io.to(drawer.socketId).emit("wordOptions", {
          options: wordOptions,
          chooseSec,
        });
      }
    },

    onTurnStart(room, payload) {
      for (const p of room.players) {
        if (!p.connected || !p.socketId) continue;
        const isDrawer = p.id === payload.drawerId;
        io.to(p.socketId).emit("turnStart", {
          drawerId: payload.drawerId,
          round: payload.round,
          totalRounds: payload.totalRounds,
          turnNumber: payload.turnNumber,
          drawTime: payload.drawTime,
          category: payload.category,
          hint: payload.hint,
          autoPicked: payload.autoPicked,
          // Strictly send secretWord ONLY to the drawer
          secretWord: isDrawer ? payload.secretWord : null,
        });
      }
    },

    onDraw(room, drawerPlayerId, cmd) {
      for (const p of room.players) {
        if (p.connected && p.socketId && p.id !== drawerPlayerId) {
          io.to(p.socketId).emit("draw", cmd);
        }
      }
    },

    onCanvasState(room, targetPlayerId, history) {
      if (targetPlayerId) {
        const target = room.players.find((p) => p.id === targetPlayerId);
        if (target && target.connected && target.socketId) {
          io.to(target.socketId).emit("canvasState", { history });
        }
        return;
      }
      io.to(room.code).emit("canvasState", { history });
    },

    onTimer(room, timeLeft, totalSec, phase) {
      io.to(room.code).emit("timer", { timeLeft, totalSec, phase });
    },

    onHint(room, hint) {
      for (const p of room.players) {
        if (p.connected && p.socketId && p.id !== room.game.currentDrawerId) {
          io.to(p.socketId).emit("hint", hint);
        }
      }
    },

    onChat(room, message, targetPlayerId = null) {
      if (targetPlayerId) {
        const target = room.players.find((p) => p.id === targetPlayerId);
        if (target && target.connected && target.socketId) {
          io.to(target.socketId).emit("chat", message);
        }
        return;
      }
      io.to(room.code).emit("chat", message);
    },

    onCorrectGuess(room, payload) {
      io.to(room.code).emit("correctGuess", payload);
    },

    onTurnEnd(room, payload) {
      io.to(room.code).emit("turnEnd", payload);
    },

    onGameOver(room, summary) {
      io.to(room.code).emit("gameOver", summary);
    },
  };

  const roomManager = new RoomManager(callbacks, {
    reconnectSec: options.reconnectSec ?? 60,
    timerOverrides: options.timerOverrides || {},
  });

  function emitError(socket, message) {
    socket.emit("errorMessage", { message });
  }

  io.on("connection", (socket) => {
    socket.on("createRoom", (payload, ack) => {
      if (!rateLimiter.allow(socket.id, "createRoom", 4, 10000)) {
        const err = "طلبات كثيرة جداً، انتظر قليلاً ثم حاول مجدداً";
        emitError(socket, err);
        if (typeof ack === "function") ack({ ok: false, error: err });
        return;
      }

      const data = payload && typeof payload === "object" ? payload : {};
      const res = roomManager.createRoom(socket.id, data);
      if (!res.ok) {
        emitError(socket, res.error);
        if (typeof ack === "function") ack({ ok: false, error: res.error });
        return;
      }

      socket.join(res.room.code);
      const state = roomManager.serializeRoomState(res.room, res.player.id);
      socket.emit("roomState", state);

      if (typeof ack === "function") {
        ack({
          ok: true,
          roomCode: res.room.code,
          playerId: res.player.id,
          token: res.player.token,
        });
      }
    });

    socket.on("joinRoom", (payload, ack) => {
      if (!rateLimiter.allow(socket.id, "joinRoom", 6, 10000)) {
        const err = "محاولات كثيرة للانضمام، انتظر بضع ثوانٍ";
        emitError(socket, err);
        if (typeof ack === "function") ack({ ok: false, error: err });
        return;
      }

      const data = payload && typeof payload === "object" ? payload : {};
      const res = roomManager.joinRoom(socket.id, data);
      if (!res.ok) {
        emitError(socket, res.error);
        if (typeof ack === "function") ack({ ok: false, error: res.error });
        return;
      }

      socket.join(res.room.code);
      callbacks.onRoomState(res.room);
      callbacks.onChat(
        res.room,
        {
          type: "system",
          text: `انضم ${res.player.nickname} إلى الغرفة ✨`,
          timestamp: Date.now(),
        },
        null
      );

      if (typeof ack === "function") {
        ack({
          ok: true,
          roomCode: res.room.code,
          playerId: res.player.id,
          token: res.player.token,
        });
      }
    });

    socket.on("reconnectPlayer", (payload, ack) => {
      const data = payload && typeof payload === "object" ? payload : {};
      const res = roomManager.reconnectPlayer(socket.id, data);
      if (!res.ok) {
        if (typeof ack === "function") ack({ ok: false, error: res.error });
        return;
      }

      const { room, player } = res;
      socket.join(room.code);
      callbacks.onRoomState(room);
      callbacks.onChat(
        room,
        {
          type: "system",
          text: `عاد ${player.nickname} إلى اللعب 🛸`,
          timestamp: Date.now(),
        },
        null
      );

      // Restore phase-specific state
      if (
        room.game.state === STATES.CHOOSING &&
        player.id === room.game.currentDrawerId
      ) {
        socket.emit("wordOptions", {
          options: room.game.wordOptions,
          chooseSec: room.game.timeLeft,
        });
      } else if (room.game.state === STATES.DRAWING) {
        socket.emit("canvasState", { history: room.game.canvasHistory });
        if (player.id !== room.game.currentDrawerId) {
          socket.emit("hint", room.game.getPublicHint());
        }
      }

      if (typeof ack === "function") {
        ack({
          ok: true,
          roomCode: room.code,
          playerId: player.id,
          token: player.token,
        });
      }
    });

    socket.on("updateSettings", (payload) => {
      const res = roomManager.updateSettings(socket.id, payload);
      if (!res.ok) {
        emitError(socket, res.error);
        return;
      }
      callbacks.onRoomState(res.room);
    });

    socket.on("setReady", (payload) => {
      const ready =
        typeof payload === "boolean"
          ? payload
          : Boolean(payload && payload.ready);
      const res = roomManager.setReady(socket.id, ready);
      if (!res.ok) {
        emitError(socket, res.error);
        return;
      }
      callbacks.onRoomState(res.room);
    });

    socket.on("startGame", () => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) {
        emitError(socket, "أنت لست داخل غرفة");
        return;
      }
      if (ctx.room.hostId !== ctx.player.id) {
        emitError(socket, "المضيف فقط يمكنه بدء اللعبة");
        return;
      }
      const res = ctx.room.game.startGame();
      if (!res.ok) {
        emitError(socket, res.error);
      }
    });

    socket.on("chooseWord", (payload) => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) {
        emitError(socket, "أنت لست داخل غرفة");
        return;
      }
      const choice =
        payload && typeof payload === "object"
          ? payload.index ?? payload.word
          : payload;
      const res = ctx.room.game.chooseWord(ctx.player.id, choice);
      if (!res.ok) {
        emitError(socket, res.error);
      }
    });

    socket.on("draw", (payload) => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) return;
      ctx.room.game.handleDraw(ctx.player.id, payload);
    });

    socket.on("undo", () => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) return;
      const res = ctx.room.game.handleUndo(ctx.player.id);
      if (!res.ok) emitError(socket, res.error);
    });

    socket.on("clear", () => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) return;
      const res = ctx.room.game.handleClear(ctx.player.id);
      if (!res.ok) emitError(socket, res.error);
    });

    socket.on("guess", (payload) => {
      if (!rateLimiter.allow(socket.id, "guess", 5, 2500)) {
        emitError(socket, "تخمينات سريعة جداً! تمهّل قليلاً");
        return;
      }
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) {
        emitError(socket, "أنت لست داخل غرفة");
        return;
      }
      const text =
        typeof payload === "string"
          ? payload
          : payload && typeof payload.text === "string"
            ? payload.text
            : "";
      const res = ctx.room.game.handleGuess(ctx.player.id, text);
      if (!res.ok) {
        emitError(socket, res.error);
      }
    });

    socket.on("playAgain", () => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (!ctx) {
        emitError(socket, "أنت لست داخل غرفة");
        return;
      }
      if (ctx.room.game.state !== STATES.GAME_OVER) {
        emitError(socket, "لم تنتهِ اللعبة بعد");
        return;
      }
      ctx.room.game.resetToLobby("بدأت جولة جديدة! استعدوا جميعاً 🚀");
    });

    socket.on("leaveRoom", () => {
      const ctx = roomManager.getContextBySocket(socket.id);
      if (ctx) {
        socket.leave(ctx.room.code);
      }
      roomManager.leaveRoom(socket.id);
    });

    socket.on("disconnect", () => {
      rateLimiter.clearSocket(socket.id);
      roomManager.handleDisconnect(socket.id);
    });
  });

  function close() {
    roomManager.destroyAll();
    return new Promise((resolve) => {
      io.close(() => {
        httpServer.close(() => resolve());
      });
    });
  }

  return { app, httpServer, io, roomManager, close };
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  const { httpServer } = createAppServer();
  httpServer.listen(PORT, () => {
    console.log(`🚀 خادم "ارسم وخمّن" يعمل الآن على المنفذ ${PORT}`);
  });
}

module.exports = { createAppServer };
