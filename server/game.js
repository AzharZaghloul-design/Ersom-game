"use strict";

const fs = require("fs");
const path = require("path");
const {
  evaluateGuess,
  buildHintMask,
  pickNextHintIndex,
} = require("./arabic");

const WORDS_DATA = JSON.parse(
  fs.readFileSync(path.join(__dirname, "words.json"), "utf8")
);

const STATES = {
  LOBBY: "LOBBY",
  CHOOSING: "CHOOSING",
  DRAWING: "DRAWING",
  TURN_RESULT: "TURN_RESULT",
  GAME_OVER: "GAME_OVER",
};

const SCORE = {
  firstGuess: 100,
  secondGuess: 70,
  drawerPerCorrect: 40,
  nobodyGuessed: 0,
};

const VALID_ROUNDS = [2, 3, 5];
const VALID_DRAW_TIMES = [45, 60, 90];
const VALID_CATEGORIES = ["الكل", ...Object.keys(WORDS_DATA)];

const ALLOWED_COLORS = [
  "#1B1446", "#FFFFFF", "#FF4D6D", "#FF7AC6",
  "#FF9F1C", "#FFD166", "#2EC4B6", "#4DE1C1",
  "#00BBF9", "#3A86FF", "#7B5CFF", "#9B5DE5",
  "#8AC926", "#6B4226", "#94A3B8", "#0F172A",
];

const ALLOWED_BRUSH_SIZES = [3, 6, 12, 20];
const ALLOWED_TOOLS = ["brush", "eraser", "fill"];

function calculateGuesserScore(guessOrder, secondsLeft) {
  const base = guessOrder === 1 ? SCORE.firstGuess : SCORE.secondGuess;
  const timeBonus = Math.max(0, Math.floor(Number(secondsLeft) || 0));
  return base + timeBonus;
}

function calculateDrawerScore(correctGuessCount) {
  const count = Math.max(0, Math.floor(Number(correctGuessCount) || 0));
  return count === 0 ? SCORE.nobodyGuessed : count * SCORE.drawerPerCorrect;
}

function createTurnOrder(playerIds) {
  const arr = [...playerIds];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getWordPool(category) {
  if (category && category !== "الكل" && Array.isArray(WORDS_DATA[category])) {
    return WORDS_DATA[category].map((word) => ({ word, category }));
  }
  const all = [];
  for (const [cat, list] of Object.entries(WORDS_DATA)) {
    for (const word of list) {
      all.push({ word, category: cat });
    }
  }
  return all;
}

function pickWordOptions(category, usedWordsSet, count = 3) {
  const pool = getWordPool(category);
  let available = pool.filter((item) => !usedWordsSet.has(item.word));

  if (available.length < count) {
    // Only reset if pool is nearly exhausted
    usedWordsSet.clear();
    available = [...pool];
  }

  // Shuffle available
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }

  return available.slice(0, count);
}

function computeRankings(players) {
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.stats?.correctGuesses || 0) - (a.stats?.correctGuesses || 0);
  });

  const ranked = [];
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].score < sorted[i - 1].score) {
      currentRank = i + 1;
    }
    ranked.push({
      id: sorted[i].id,
      nickname: sorted[i].nickname,
      avatar: sorted[i].avatar,
      score: sorted[i].score,
      rank: currentRank,
      stats: { ...sorted[i].stats },
    });
  }

  const topScore = ranked.length > 0 ? ranked[0].score : 0;
  const winners = ranked.filter((p) => p.rank === 1);

  // Compute highlight stats
  let fastestGuesser = null;
  let bestDrawer = null;
  let mostCorrect = null;

  for (const p of ranked) {
    if (
      p.stats.fastestGuessSec !== null &&
      (fastestGuesser === null ||
        p.stats.fastestGuessSec < fastestGuesser.value)
    ) {
      fastestGuesser = {
        nickname: p.nickname,
        avatar: p.avatar,
        value: p.stats.fastestGuessSec,
      };
    }
    if (
      p.stats.drawerPoints > 0 &&
      (bestDrawer === null || p.stats.drawerPoints > bestDrawer.value)
    ) {
      bestDrawer = {
        nickname: p.nickname,
        avatar: p.avatar,
        value: p.stats.drawerPoints,
      };
    }
    if (
      p.stats.correctGuesses > 0 &&
      (mostCorrect === null || p.stats.correctGuesses > mostCorrect.value)
    ) {
      mostCorrect = {
        nickname: p.nickname,
        avatar: p.avatar,
        value: p.stats.correctGuesses,
      };
    }
  }

  return {
    rankings: ranked,
    winners,
    isTie: winners.length > 1,
    topScore,
    highlights: {
      fastestGuesser,
      bestDrawer,
      mostCorrect,
    },
  };
}

function validateDrawCommand(cmd) {
  if (!cmd || typeof cmd !== "object") return null;

  const tool = cmd.tool;
  if (!ALLOWED_TOOLS.includes(tool)) return null;

  if (tool === "fill") {
    const x = Number(cmd.x);
    const y = Number(cmd.y);
    const color = typeof cmd.color === "string" ? cmd.color.toUpperCase() : "";
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    if (!ALLOWED_COLORS.includes(color)) return null;
    return { tool: "fill", x, y, color };
  }

  // brush or eraser
  const size = Number(cmd.size);
  if (!ALLOWED_BRUSH_SIZES.includes(size)) return null;

  const color =
    tool === "eraser"
      ? "#FFFFFF"
      : typeof cmd.color === "string"
        ? cmd.color.toUpperCase()
        : "";
  if (tool === "brush" && !ALLOWED_COLORS.includes(color)) return null;

  if (!Array.isArray(cmd.points) || cmd.points.length === 0 || cmd.points.length > 200) {
    return null;
  }

  const sanitizedPoints = [];
  for (const pt of cmd.points) {
    if (!pt || typeof pt !== "object") return null;
    const px = Number(pt.x);
    const py = Number(pt.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
    sanitizedPoints.push({
      x: Math.max(0, Math.min(1, px)),
      y: Math.max(0, Math.min(1, py)),
    });
  }

  const strokeId =
    typeof cmd.strokeId === "string" && cmd.strokeId.length <= 48
      ? cmd.strokeId
      : null;

  return {
    tool,
    color,
    size,
    points: sanitizedPoints,
    strokeId,
    isStart: Boolean(cmd.isStart),
  };
}

class GameStateMachine {
  constructor(room, callbacks, timerOverrides = {}) {
    this.room = room;
    this.cb = callbacks;
    this.timersConfig = {
      chooseWordSec: timerOverrides.chooseWordSec ?? 15,
      drawSec: timerOverrides.drawSec ?? null, // null means use room.settings.drawTime
      revealSec: timerOverrides.revealSec ?? 6,
    };

    this.state = STATES.LOBBY;
    this.turnOrder = [];
    this.currentRound = 0;
    this.currentTurnIndex = 0; // 0..2 within round
    this.currentDrawerId = null;

    this.wordOptions = [];
    this.secretWord = null;
    this.secretCategory = null;
    this.usedWords = new Set();

    this.revealedIndices = [];
    this.correctGuessers = []; // ordered array of playerIds
    this.turnPoints = {}; // playerId -> points earned this turn
    this.turnDrawStartTs = 0;
    this.timeLeft = 0;
    this.hintSchedule = new Set();

    // Canvas operations for replay & undo
    // Each entry is either { type: 'stroke', strokeId, tool, color, size, points: [...] } or { type: 'fill', x, y, color }
    this.canvasHistory = [];
    this.lastDrawingSnapshot = [];

    this._interval = null;
    this._timeout = null;
  }

  clearTimers() {
    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }
    if (this._timeout) {
      clearTimeout(this._timeout);
      this._timeout = null;
    }
  }

  destroy() {
    this.clearTimers();
  }

  getDrawDuration() {
    if (this.timersConfig.drawSec !== null) {
      return this.timersConfig.drawSec;
    }
    return this.room.settings.drawTime;
  }

  canStart() {
    if (this.state !== STATES.LOBBY) {
      return { ok: false, error: "اللعبة قيد التشغيل بالفعل" };
    }
    const connected = this.room.players.filter((p) => p.connected);
    if (this.room.players.length !== 3 || connected.length !== 3) {
      return { ok: false, error: "يجب وجود ٣ لاعبين متصلين للبدء" };
    }
    const allReady = this.room.players.every((p) => p.ready);
    if (!allReady) {
      return { ok: false, error: "يجب أن يكون جميع اللاعبين مستعدين للبدء" };
    }
    return { ok: true };
  }

  startGame() {
    const check = this.canStart();
    if (!check.ok) return check;

    this.clearTimers();
    this.usedWords.clear();
    this.turnOrder = createTurnOrder(this.room.players.map((p) => p.id));
    this.currentRound = 1;
    this.currentTurnIndex = 0;

    for (const p of this.room.players) {
      p.score = 0;
      p.hasGuessed = false;
      p.stats = {
        correctGuesses: 0,
        fastestGuessSec: null,
        drawerPoints: 0,
        turnsDrawn: 0,
      };
    }

    this.startTurn();
    return { ok: true };
  }

  startTurn() {
    this.clearTimers();

    this.state = STATES.CHOOSING;
    this.currentDrawerId = this.turnOrder[this.currentTurnIndex];
    this.secretWord = null;
    this.secretCategory = null;
    this.revealedIndices = [];
    this.correctGuessers = [];
    this.turnPoints = {};
    this.canvasHistory = [];
    this.hintSchedule.clear();

    for (const p of this.room.players) {
      p.hasGuessed = false;
      this.turnPoints[p.id] = 0;
    }

    this.wordOptions = pickWordOptions(this.room.settings.category, this.usedWords, 3);
    this.timeLeft = this.timersConfig.chooseWordSec;

    this.cb.onRoomState(this.room);
    this.cb.onWordOptions(this.room, this.currentDrawerId, this.wordOptions, this.timeLeft);
    this.cb.onTimer(this.room, this.timeLeft, this.timersConfig.chooseWordSec, STATES.CHOOSING);

    this._interval = setInterval(() => {
      this.timeLeft -= 1;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.clearTimers();
        // Auto-pick random word on timeout
        if (this.state === STATES.CHOOSING && this.wordOptions.length > 0) {
          const autoIdx = Math.floor(Math.random() * this.wordOptions.length);
          this.chooseWord(this.currentDrawerId, autoIdx, true);
        }
      } else {
        this.cb.onTimer(this.room, this.timeLeft, this.timersConfig.chooseWordSec, STATES.CHOOSING);
      }
    }, 1000);
  }

  chooseWord(playerId, optionIndexOrWord, isAuto = false) {
    if (this.state !== STATES.CHOOSING) {
      return { ok: false, error: "ليس وقت اختيار الكلمة الآن" };
    }
    if (playerId !== this.currentDrawerId) {
      return { ok: false, error: "الرسام فقط يمكنه اختيار الكلمة" };
    }

    let chosen = null;
    if (typeof optionIndexOrWord === "number" && this.wordOptions[optionIndexOrWord]) {
      chosen = this.wordOptions[optionIndexOrWord];
    } else if (typeof optionIndexOrWord === "string") {
      chosen = this.wordOptions.find((w) => w.word === optionIndexOrWord) || null;
    }

    if (!chosen) {
      return { ok: false, error: "خيار الكلمة غير صالح" };
    }

    this.clearTimers();
    this.secretWord = chosen.word;
    this.secretCategory = chosen.category;
    this.usedWords.add(this.secretWord);
    this.wordOptions = [];
    this.state = STATES.DRAWING;
    this.canvasHistory = [];
    this.revealedIndices = [];
    this.turnDrawStartTs = Date.now();

    const drawer = this.room.players.find((p) => p.id === this.currentDrawerId);
    if (drawer) {
      drawer.stats.turnsDrawn += 1;
    }

    const totalSec = this.getDrawDuration();
    this.timeLeft = totalSec;

    // Schedule hints at 30s and 15s left (per spec)
    this.hintSchedule.clear();
    if (totalSec > 30) this.hintSchedule.add(30);
    if (totalSec > 15) this.hintSchedule.add(15);

    const initialHint = buildHintMask(this.secretWord, this.revealedIndices);

    this.cb.onRoomState(this.room);
    this.cb.onTurnStart(this.room, {
      drawerId: this.currentDrawerId,
      round: this.currentRound,
      totalRounds: this.room.settings.rounds,
      turnNumber: this.currentTurnIndex + 1,
      drawTime: totalSec,
      secretWord: this.secretWord,
      category: this.secretCategory,
      hint: initialHint,
      autoPicked: isAuto,
    });
    this.cb.onCanvasState(this.room, null, this.canvasHistory);
    this.cb.onTimer(this.room, this.timeLeft, totalSec, STATES.DRAWING);

    this._interval = setInterval(() => {
      this.timeLeft -= 1;

      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.cb.onTimer(this.room, 0, totalSec, STATES.DRAWING);
        this.endTurn("timeUp");
        return;
      }

      if (this.hintSchedule.has(this.timeLeft)) {
        this.hintSchedule.delete(this.timeLeft);
        const nextIdx = pickNextHintIndex(this.secretWord, this.revealedIndices);
        if (nextIdx !== null) {
          this.revealedIndices.push(nextIdx);
          const updatedHint = buildHintMask(this.secretWord, this.revealedIndices);
          this.cb.onHint(this.room, updatedHint);
        }
      }

      this.cb.onTimer(this.room, this.timeLeft, totalSec, STATES.DRAWING);
    }, 1000);

    return { ok: true };
  }

  handleDraw(playerId, rawCmd) {
    if (this.state !== STATES.DRAWING) return { ok: false, error: "لا يمكن الرسم الآن" };
    if (playerId !== this.currentDrawerId) return { ok: false, error: "الرسام فقط يمكنه الرسم" };

    const cmd = validateDrawCommand(rawCmd);
    if (!cmd) return { ok: false, error: "بيانات الرسم غير صالحة" };

    if (cmd.tool === "fill") {
      this.canvasHistory.push({
        type: "fill",
        x: cmd.x,
        y: cmd.y,
        color: cmd.color,
      });
    } else {
      // Merge into existing stroke if strokeId matches the last entry
      const last = this.canvasHistory[this.canvasHistory.length - 1];
      if (
        !cmd.isStart &&
        cmd.strokeId &&
        last &&
        last.type === "stroke" &&
        last.strokeId === cmd.strokeId
      ) {
        last.points.push(...cmd.points);
      } else {
        this.canvasHistory.push({
          type: "stroke",
          strokeId: cmd.strokeId || `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          tool: cmd.tool,
          color: cmd.color,
          size: cmd.size,
          points: [...cmd.points],
        });
      }
    }

    // Cap history size to prevent memory abuse
    if (this.canvasHistory.length > 800) {
      this.canvasHistory = this.canvasHistory.slice(-800);
    }

    this.cb.onDraw(this.room, playerId, cmd);
    return { ok: true };
  }

  handleUndo(playerId) {
    if (this.state !== STATES.DRAWING) return { ok: false, error: "لا يمكن التراجع الآن" };
    if (playerId !== this.currentDrawerId) return { ok: false, error: "الرسام فقط يمكنه التراجع" };

    if (this.canvasHistory.length > 0) {
      this.canvasHistory.pop();
      this.cb.onCanvasState(this.room, null, this.canvasHistory);
    }
    return { ok: true };
  }

  handleClear(playerId) {
    if (this.state !== STATES.DRAWING) return { ok: false, error: "لا يمكن مسح اللوحة الآن" };
    if (playerId !== this.currentDrawerId) return { ok: false, error: "الرسام فقط يمكنه مسح اللوحة" };

    this.canvasHistory = [];
    this.cb.onCanvasState(this.room, null, this.canvasHistory);
    return { ok: true };
  }

  handleGuess(playerId, rawText) {
    if (this.state !== STATES.DRAWING) {
      return { ok: false, error: "التخمين متاح أثناء الرسم فقط" };
    }
    if (playerId === this.currentDrawerId) {
      return { ok: false, error: "لا يمكن للرسام الكتابة أثناء دوره" };
    }

    const player = this.room.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: "اللاعب غير موجود" };

    if (typeof rawText !== "string") {
      return { ok: false, error: "نص التخمين غير صالح" };
    }
    const text = rawText.trim().slice(0, 60);
    if (!text) return { ok: false, error: "اكتب تخميناً أولاً" };

    // Players who already guessed cannot leak the word in chat
    if (player.hasGuessed) {
      return { ok: false, error: "لقد خمّنت الكلمة بالفعل!" };
    }

    const result = evaluateGuess(text, this.secretWord);

    if (result === "exact") {
      player.hasGuessed = true;
      this.correctGuessers.push(player.id);
      const guessOrder = this.correctGuessers.length;
      const earned = calculateGuesserScore(guessOrder, this.timeLeft);

      player.score += earned;
      this.turnPoints[player.id] = (this.turnPoints[player.id] || 0) + earned;
      player.stats.correctGuesses += 1;

      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - this.turnDrawStartTs) / 1000)
      );
      if (
        player.stats.fastestGuessSec === null ||
        elapsedSec < player.stats.fastestGuessSec
      ) {
        player.stats.fastestGuessSec = elapsedSec;
      }

      // Award drawer 40 points per correct guess
      const drawer = this.room.players.find((p) => p.id === this.currentDrawerId);
      if (drawer) {
        drawer.score += SCORE.drawerPerCorrect;
        this.turnPoints[drawer.id] =
          (this.turnPoints[drawer.id] || 0) + SCORE.drawerPerCorrect;
        drawer.stats.drawerPoints += SCORE.drawerPerCorrect;
      }

      // Correct guess text is NEVER broadcast to others
      this.cb.onCorrectGuess(this.room, {
        playerId: player.id,
        nickname: player.nickname,
        avatar: player.avatar,
        guessOrder,
        pointsEarned: earned,
        drawerPointsEarned: SCORE.drawerPerCorrect,
        drawerId: this.currentDrawerId,
      });
      this.cb.onRoomState(this.room);

      // End turn if both guessers guessed correctly (all non-drawer players)
      const guessers = this.room.players.filter((p) => p.id !== this.currentDrawerId);
      const allGuessed =
        guessers.length > 0 && guessers.every((g) => g.hasGuessed);

      if (allGuessed) {
        this.endTurn("bothGuessersCorrect");
      }

      return { ok: true, match: "exact" };
    }

    if (result === "close") {
      // Private message only to the guessing player
      this.cb.onChat(
        this.room,
        {
          type: "close",
          playerId: player.id,
          nickname: player.nickname,
          text: "قريب جداً!",
          originalGuess: text,
          private: true,
          timestamp: Date.now(),
        },
        player.id
      );
      return { ok: true, match: "close" };
    }

    // Normal miss -> broadcast to everyone
    this.cb.onChat(
      this.room,
      {
        type: "guess",
        playerId: player.id,
        nickname: player.nickname,
        avatar: player.avatar,
        text,
        private: false,
        timestamp: Date.now(),
      },
      null
    );

    return { ok: true, match: "miss" };
  }

  endTurn(reason) {
    if (this.state !== STATES.DRAWING && this.state !== STATES.CHOOSING) return;
    this.clearTimers();

    this.state = STATES.TURN_RESULT;
    this.lastDrawingSnapshot = [...this.canvasHistory];
    this.timeLeft = this.timersConfig.revealSec;

    const pointsBreakdown = this.room.players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      pointsEarned: this.turnPoints[p.id] || 0,
      totalScore: p.score,
      isDrawer: p.id === this.currentDrawerId,
      guessed: p.hasGuessed,
    }));

    this.cb.onRoomState(this.room);
    this.cb.onTurnEnd(this.room, {
      reason,
      secretWord: this.secretWord || "—",
      category: this.secretCategory || "",
      drawerId: this.currentDrawerId,
      pointsBreakdown,
      drawingHistory: this.lastDrawingSnapshot,
      revealSec: this.timersConfig.revealSec,
    });
    this.cb.onTimer(this.room, this.timeLeft, this.timersConfig.revealSec, STATES.TURN_RESULT);

    this._interval = setInterval(() => {
      this.timeLeft -= 1;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.clearTimers();
        this.advanceAfterTurn();
      } else {
        this.cb.onTimer(this.room, this.timeLeft, this.timersConfig.revealSec, STATES.TURN_RESULT);
      }
    }, 1000);
  }

  advanceAfterTurn() {
    this.currentTurnIndex += 1;
    if (this.currentTurnIndex >= this.turnOrder.length) {
      this.currentTurnIndex = 0;
      this.currentRound += 1;
    }

    if (this.currentRound > this.room.settings.rounds) {
      this.finishGame();
    } else {
      this.startTurn();
    }
  }

  finishGame() {
    this.clearTimers();
    this.state = STATES.GAME_OVER;
    const summary = computeRankings(this.room.players);
    this.cb.onRoomState(this.room);
    this.cb.onGameOver(this.room, summary);
  }

  resetToLobby(noticeMessage = null) {
    this.clearTimers();
    this.state = STATES.LOBBY;
    this.turnOrder = [];
    this.currentRound = 0;
    this.currentTurnIndex = 0;
    this.currentDrawerId = null;
    this.wordOptions = [];
    this.secretWord = null;
    this.secretCategory = null;
    this.revealedIndices = [];
    this.correctGuessers = [];
    this.turnPoints = {};
    this.canvasHistory = [];
    this.lastDrawingSnapshot = [];
    this.timeLeft = 0;

    for (const p of this.room.players) {
      p.ready = false;
      p.hasGuessed = false;
      p.score = 0;
    }

    this.cb.onRoomState(this.room);
    if (noticeMessage) {
      this.cb.onChat(
        this.room,
        {
          type: "system",
          text: noticeMessage,
          timestamp: Date.now(),
        },
        null
      );
    }
  }

  getPublicHint() {
    if (!this.secretWord) return null;
    return buildHintMask(this.secretWord, this.revealedIndices);
  }
}

module.exports = {
  STATES,
  SCORE,
  VALID_ROUNDS,
  VALID_DRAW_TIMES,
  VALID_CATEGORIES,
  ALLOWED_COLORS,
  ALLOWED_BRUSH_SIZES,
  ALLOWED_TOOLS,
  WORDS_DATA,
  calculateGuesserScore,
  calculateDrawerScore,
  createTurnOrder,
  pickWordOptions,
  computeRankings,
  validateDrawCommand,
  GameStateMachine,
};
