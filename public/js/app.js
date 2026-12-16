"use strict";

(function initGameApp() {
  // ==================== 9 ORIGINAL CUTE SVG SPACE CREATURES ====================
  const SPACE_AVATARS = [
    {
      name: "نجمي",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#31247A"/><path d="M32 10 L38 23 L52 25 L42 35 L44 49 L32 42 L20 49 L22 35 L12 25 L26 23 Z" fill="#FFD166" stroke="#FFF" stroke-width="2" stroke-linejoin="round"/><circle cx="27" cy="31" r="2.6" fill="#1B1446"/><circle cx="37" cy="31" r="2.6" fill="#1B1446"/><path d="M28 37 Q32 41 36 37" fill="none" stroke="#1B1446" stroke-width="2.2" stroke-linecap="round"/><circle cx="23" cy="34" r="2.2" fill="#FF7AC6"/><circle cx="41" cy="34" r="2.2" fill="#FF7AC6"/></svg>`,
    },
    {
      name: "قمور",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#2A1E68"/><ellipse cx="22" cy="18" rx="5" ry="12" fill="#E8E1FF" transform="rotate(-12 22 18)"/><ellipse cx="42" cy="18" rx="5" ry="12" fill="#E8E1FF" transform="rotate(12 42 18)"/><ellipse cx="22" cy="19" rx="2.5" ry="7" fill="#FF7AC6" transform="rotate(-12 22 19)"/><ellipse cx="42" cy="19" rx="2.5" ry="7" fill="#FF7AC6" transform="rotate(12 42 19)"/><circle cx="32" cy="38" r="16" fill="#F5F0FF"/><circle cx="26" cy="36" r="2.6" fill="#1B1446"/><circle cx="38" cy="36" r="2.6" fill="#1B1446"/><path d="M29 42 Q32 45 35 42" fill="none" stroke="#1B1446" stroke-width="2.2" stroke-linecap="round"/><circle cx="21" cy="40" r="2.6" fill="#FF7AC6" opacity="0.75"/><circle cx="43" cy="40" r="2.6" fill="#FF7AC6" opacity="0.75"/></svg>`,
    },
    {
      name: "زحلول",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#251B5E"/><ellipse cx="32" cy="37" rx="24" ry="7" fill="none" stroke="#FFD166" stroke-width="3.5" transform="rotate(-14 32 37)"/><path d="M19 25 L23 15 L30 22 Z" fill="#FF7AC6"/><path d="M45 25 L41 15 L34 22 Z" fill="#FF7AC6"/><circle cx="32" cy="34" r="15" fill="#FF9ED8"/><circle cx="26" cy="33" r="2.6" fill="#1B1446"/><circle cx="38" cy="33" r="2.6" fill="#1B1446"/><path d="M29 38 Q32 41 35 38" fill="none" stroke="#1B1446" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    {
      name: "فطوم الفضائي",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#1D2B5C"/><line x1="25" y1="22" x2="20" y2="12" stroke="#4DE1C1" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="11" r="3.5" fill="#FFD166"/><line x1="39" y1="22" x2="44" y2="12" stroke="#4DE1C1" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="11" r="3.5" fill="#FFD166"/><rect x="16" y="21" width="32" height="29" rx="15" fill="#4DE1C1"/><circle cx="25" cy="34" r="3.2" fill="#1B1446"/><circle cx="39" cy="34" r="3.2" fill="#1B1446"/><circle cx="26" cy="33" r="1.1" fill="#FFF"/><circle cx="40" cy="33" r="1.1" fill="#FFF"/><path d="M27 42 Q32 46 37 42" fill="none" stroke="#1B1446" stroke-width="2.3" stroke-linecap="round"/></svg>`,
    },
    {
      name: "شهاب",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#2E1B5E"/><path d="M16 26 L21 12 L30 22 Z" fill="#FF9F1C"/><path d="M48 26 L43 12 L34 22 Z" fill="#FF9F1C"/><ellipse cx="32" cy="36" rx="17" ry="15" fill="#FFB347"/><ellipse cx="32" cy="42" rx="11" ry="8" fill="#FFF4E0"/><circle cx="25" cy="34" r="2.7" fill="#1B1446"/><circle cx="39" cy="34" r="2.7" fill="#1B1446"/><polygon points="30,39 34,39 32,42" fill="#1B1446"/><circle cx="20" cy="38" r="2.4" fill="#FF7AC6"/></svg>`,
    },
    {
      name: "كوكبي",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#231957"/><circle cx="20" cy="21" r="6" fill="#A688FF"/><circle cx="44" cy="21" r="6" fill="#A688FF"/><circle cx="32" cy="35" r="16" fill="#7B5CFF"/><ellipse cx="32" cy="40" rx="8" ry="6" fill="#DDD2FF"/><circle cx="26" cy="32" r="2.6" fill="#FFF"/><circle cx="38" cy="32" r="2.6" fill="#FFF"/><circle cx="26.6" cy="32" r="1.3" fill="#1B1446"/><circle cx="38.6" cy="32" r="1.3" fill="#1B1446"/><path d="M29 41 Q32 44 35 41" fill="none" stroke="#1B1446" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    {
      name: "مجرة",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#1E1850"/><ellipse cx="32" cy="35" rx="16" ry="18" fill="#5D9BFF"/><circle cx="25" cy="31" r="6.5" fill="#FFF"/><circle cx="39" cy="31" r="6.5" fill="#FFF"/><circle cx="25.5" cy="31" r="3" fill="#1B1446"/><circle cx="38.5" cy="31" r="3" fill="#1B1446"/><polygon points="29,37 35,37 32,42" fill="#FFD166"/><path d="M18 18 L24 23 L17 26 Z" fill="#5D9BFF"/><path d="M46 18 L40 23 L47 26 Z" fill="#5D9BFF"/></svg>`,
    },
    {
      name: "رائد",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#1B2A52"/><circle cx="32" cy="34" r="18" fill="rgba(255,255,255,0.22)" stroke="#FFF" stroke-width="2.2"/><circle cx="24" cy="24" r="5" fill="#8AC926"/><circle cx="40" cy="24" r="5" fill="#8AC926"/><ellipse cx="32" cy="36" rx="13" ry="10" fill="#8AC926"/><circle cx="24" cy="24" r="2.3" fill="#1B1446"/><circle cx="40" cy="24" r="2.3" fill="#1B1446"/><path d="M26 38 Q32 43 38 38" fill="none" stroke="#1B1446" stroke-width="2.2" stroke-linecap="round"/><circle cx="23" cy="36" r="2.2" fill="#FF7AC6"/></svg>`,
    },
    {
      name: "غيمة",
      svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#2A1D60"/><circle cx="23" cy="35" r="11" fill="#FFFFFF"/><circle cx="41" cy="35" r="11" fill="#FFFFFF"/><circle cx="32" cy="27" r="12" fill="#FFFFFF"/><rect x="21" y="34" width="22" height="12" fill="#FFFFFF"/><circle cx="27" cy="34" r="2.5" fill="#1B1446"/><circle cx="37" cy="34" r="2.5" fill="#1B1446"/><path d="M29 39 Q32 42 35 39" fill="none" stroke="#1B1446" stroke-width="2.1" stroke-linecap="round"/><circle cx="22" cy="37" r="2.4" fill="#FF7AC6" opacity="0.8"/><circle cx="42" cy="37" r="2.4" fill="#FF7AC6" opacity="0.8"/></svg>`,
    },
  ];

  const SESSION_KEY = "ersom_khammen_session_v1";

  // ==================== APP STATE ====================
  const state = {
    socket: null,
    playerId: null,
    token: null,
    roomCode: null,
    selectedAvatar: 0,
    roomState: null,
    currentScreen: "home",
    busyAction: false,
    canvasCtrl: null,
    lastPlayerCount: 0,
  };

  // ==================== DOM HELPERS ====================
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    if (typeof str !== "string") return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toArabicDigits(num) {
    return String(num).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  }

  function getAvatarSvg(index) {
    const item = SPACE_AVATARS[index] || SPACE_AVATARS[0];
    return item.svg;
  }

  function showToast(message, type = "info") {
    const container = $("toastContainer");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-10px)";
      el.style.transition = "all 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function switchScreen(screenName) {
    state.currentScreen = screenName;
    document.querySelectorAll(".screen").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `screen-${screenName}`);
    });

    const inRoom = screenName !== "home";
    $("settingsLeaveWrap").classList.toggle("hidden", !inRoom);

    if (screenName === "drawing" && state.canvasCtrl) {
      setTimeout(() => state.canvasCtrl.resizeAndReplay(), 60);
    }
  }

  function saveSession(data) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch (_e) {
      // Ignore storage failures
    }
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (_e) {
      // Ignore
    }
  }

  // ==================== VISUAL EFFECTS ====================
  function initStarfield() {
    const layer = $("starsLayer");
    const count = 48;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const star = document.createElement("span");
      star.className = "star-dot";
      const size = 1.5 + Math.random() * 2.8;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.left = `${Math.random() * 100}%`;
      star.style.setProperty("--dur", `${2.2 + Math.random() * 3.5}s`);
      star.style.setProperty("--delay", `${Math.random() * 3}s`);
      frag.appendChild(star);
    }
    layer.appendChild(frag);
  }

  function launchConfetti(count = 75) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = $("confettiCanvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#7B5CFF", "#FF7AC6", "#4DE1C1", "#FFD166", "#FFFFFF"];
    const pieces = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: -10 - Math.random() * 120,
      w: 7 + Math.random() * 6,
      h: 5 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 5,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
    }));

    let frame = 0;
    function tick() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vrot;
        if (p.y < canvas.height + 30) alive = true;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive && frame < 150) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  function showFloatingScore(text) {
    const container = $("floatingScores");
    const el = document.createElement("div");
    el.className = "float-score";
    el.textContent = text;
    el.style.left = `${35 + Math.random() * 30}%`;
    el.style.top = `${42 + Math.random() * 14}%`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  // ==================== BUILD AVATAR & COLOR PICKERS ====================
  function renderAvatarPicker() {
    const grid = $("avatarPicker");
    grid.innerHTML = "";
    SPACE_AVATARS.forEach((av, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `avatar-option ${idx === state.selectedAvatar ? "selected" : ""}`;
      btn.title = av.name;
      btn.setAttribute("aria-label", `شخصية ${av.name}`);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(idx === state.selectedAvatar));
      btn.innerHTML = av.svg;
      btn.addEventListener("click", () => {
        state.selectedAvatar = idx;
        grid.querySelectorAll(".avatar-option").forEach((b, i) => {
          b.classList.toggle("selected", i === idx);
          b.setAttribute("aria-checked", String(i === idx));
        });
      });
      grid.appendChild(btn);
    });
  }

  function renderColorPalette() {
    const wrap = $("colorPalette");
    wrap.innerHTML = "";
    window.GameCanvas.PALETTE_COLORS.forEach((hex, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `color-swatch ${idx === 0 ? "active" : ""}`;
      btn.style.background = hex;
      btn.title = "اختيار اللون";
      btn.setAttribute("aria-label", "اختيار اللون");
      btn.addEventListener("click", () => {
        if (!state.canvasCtrl) return;
        state.canvasCtrl.setColor(hex);
        wrap.querySelectorAll(".color-swatch").forEach((s) => s.classList.remove("active"));
        btn.classList.add("active");
        // Switch active tool indicator back to brush if eraser was selected
        const eraserBtn = document.querySelector('.tool-btn[data-tool="eraser"]');
        if (eraserBtn && eraserBtn.classList.contains("active")) {
          document.querySelectorAll(".tool-btn[data-tool]").forEach((t) => t.classList.remove("active"));
          document.querySelector('.tool-btn[data-tool="brush"]').classList.add("active");
        }
      });
      wrap.appendChild(btn);
    });
  }

  // ==================== RENDERING SCREENS ====================
  function renderLobby(rs) {
    $("lobbyRoomCode").textContent = rs.code;
    $("lobbyPlayerCount").textContent = toArabicDigits(rs.players.length);

    const listEl = $("lobbyPlayerList");
    listEl.innerHTML = "";

    const me = rs.players.find((p) => p.id === state.playerId);
    const isHost = rs.hostId === state.playerId;

    for (let i = 0; i < 3; i++) {
      const p = rs.players[i];
      const slot = document.createElement("div");

      if (!p) {
        slot.className = "player-slot empty";
        slot.textContent = "🛸 بانتظار انضمام صديق...";
      } else {
        slot.className = `player-slot ${p.ready ? "ready" : ""}`;
        const hostCrown = p.isHost ? " 👑" : "";
        const youTag = p.id === state.playerId ? " (أنت)" : "";
        let statusClass = "wait";
        let statusText = "غير مستعد";
        if (!p.connected) {
          statusClass = "offline";
          statusText = "منقطع...";
        } else if (p.ready) {
          statusClass = "ready";
          statusText = "مستعد ✓";
        }

        slot.innerHTML = `
          <div class="player-info">
            <div class="player-avatar-box">${getAvatarSvg(p.avatar)}</div>
            <div>
              <div class="player-name">${escapeHtml(p.nickname)}${hostCrown}${youTag}</div>
              <div class="player-sub">${p.isHost ? "مضيف الغرفة" : "لاعب فضائي"}</div>
            </div>
          </div>
          <span class="status-pill ${statusClass}">${statusText}</span>
        `;
      }
      listEl.appendChild(slot);
    }

    // Ready button
    const btnReady = $("btnReadyToggle");
    if (me && me.ready) {
      btnReady.textContent = "⏳ إلغاء الاستعداد";
      btnReady.className = "btn btn-ghost btn-lg";
    } else {
      btnReady.textContent = "✅ أنا مستعد!";
      btnReady.className = "btn btn-mint btn-lg";
    }

    // Host start button
    const btnStart = $("btnStartGame");
    btnStart.classList.toggle("hidden", !isHost);
    const allConnected = rs.players.length === 3 && rs.players.every((p) => p.connected);
    const allReady = allConnected && rs.players.every((p) => p.ready);
    btnStart.disabled = !allReady;

    // Lobby helper text
    const hintEl = $("lobbyHintText");
    if (rs.players.length < 3) {
      hintEl.textContent = `بقي ${toArabicDigits(3 - rs.players.length)} للانضمام! شارك رابط الدعوة مع أصدقائك ✨`;
    } else if (!allReady) {
      hintEl.textContent = "بانتظار ضغط جميع اللاعبين على زر الاستعداد...";
    } else if (isHost) {
      hintEl.textContent = "الجميع مستعد! اضغط على ابدأ اللعبة الآن 🚀";
    } else {
      hintEl.textContent = "الجميع مستعد! بانتظار المضيف لبدء اللعبة 🚀";
    }

    // Sync settings chips
    $("hostBadgeNote").textContent = isHost ? "أنت المضيف" : "المضيف يتحكم";

    document.querySelectorAll("#settingRounds .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.rounds) === rs.settings.rounds);
      btn.disabled = !isHost;
    });
    document.querySelectorAll("#settingDrawTime .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.time) === rs.settings.drawTime);
      btn.disabled = !isHost;
    });
    document.querySelectorAll("#settingCategory .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.category === rs.settings.category);
      btn.disabled = !isHost;
    });
  }

  function renderChoosingScreen(rs) {
    $("chooseRoundBadge").textContent = `الجولة ${toArabicDigits(rs.round)} من ${toArabicDigits(rs.totalRounds)}`;
    const isDrawer = rs.currentDrawerId === state.playerId;
    const drawer = rs.players.find((p) => p.id === rs.currentDrawerId);

    $("drawerChooseView").classList.toggle("hidden", !isDrawer);
    $("guesserWaitView").classList.toggle("hidden", isDrawer);

    if (!isDrawer && drawer) {
      $("waitingDrawerName").textContent = drawer.nickname;
      $("waitingDrawerAvatar").innerHTML = getAvatarSvg(drawer.avatar);
    }
  }

  function renderDrawingHUD(rs) {
    const isDrawer = rs.currentDrawerId === state.playerId;
    const drawer = rs.players.find((p) => p.id === rs.currentDrawerId);
    const me = rs.players.find((p) => p.id === state.playerId);

    $("hudRoundCounter").textContent = `الجولة ${toArabicDigits(rs.round)} من ${toArabicDigits(rs.totalRounds)}`;
    if (drawer) {
      $("hudDrawerName").textContent = drawer.nickname;
      $("hudDrawerAvatar").innerHTML = getAvatarSvg(drawer.avatar);
    }

    // Word / Hint Display
    $("wordHintCategory").textContent = rs.secretCategory ? `الفئة: ${rs.secretCategory}` : "";
    const hintDisplay = $("wordHintDisplay");
    const countEl = $("wordLetterCount");

    if (isDrawer && rs.secretWord) {
      hintDisplay.textContent = rs.secretWord;
      hintDisplay.classList.add("secret-word-drawer");
      countEl.textContent = "ارسم هذه الكلمة لأصدقائك!";
    } else if (rs.hint) {
      hintDisplay.textContent = rs.hint.mask;
      hintDisplay.classList.remove("secret-word-drawer");
      countEl.textContent = `${toArabicDigits(rs.hint.letterCount)} حروف`;
    }

    // Canvas permissions & toolbar
    if (state.canvasCtrl) {
      state.canvasCtrl.setCanDraw(isDrawer);
    }
    $("drawingToolbar").classList.toggle("hidden", !isDrawer);
    $("drawerNoticeOverlay").classList.toggle("hidden", !isDrawer);

    // Chat input rules (drawer cannot chat; already guessed cannot chat)
    const guessInput = $("guessInput");
    const sendBtn = $("btnSendGuess");
    const statusTag = $("chatStatusTag");

    if (isDrawer) {
      guessInput.disabled = true;
      sendBtn.disabled = true;
      guessInput.placeholder = "الرسام لا يمكنه الكتابة أثناء الرسم 🎨";
      statusTag.textContent = "دورك في الرسم";
    } else if (me && me.hasGuessed) {
      guessInput.disabled = true;
      sendBtn.disabled = true;
      guessInput.placeholder = "أحسنت! خمّنت الكلمة بنجاح ✨";
      statusTag.textContent = "خمّنتها ✓";
    } else {
      guessInput.disabled = false;
      sendBtn.disabled = false;
      guessInput.placeholder = "اكتب تخمينك هنا...";
      statusTag.textContent = "خمّن الكلمة!";
    }

    // Scoreboard
    const sb = $("scoreboardList");
    sb.innerHTML = "";
    const sorted = [...rs.players].sort((a, b) => b.score - a.score);
    sorted.forEach((p) => {
      const row = document.createElement("div");
      row.className = "score-row";
      if (p.isDrawer) row.classList.add("is-drawer");
      if (p.hasGuessed) row.classList.add("has-guessed");
      if (!p.connected) row.classList.add("offline");

      const badge = p.isDrawer ? "🎨" : p.hasGuessed ? "✅" : "";
      row.innerHTML = `
        <div class="score-avatar">${getAvatarSvg(p.avatar)}</div>
        <div class="score-meta">
          <div class="score-name">${escapeHtml(p.nickname)} ${badge}</div>
          <div class="score-pts">${toArabicDigits(p.score)} نقطة</div>
        </div>
      `;
      sb.appendChild(row);
    });
  }

  function updateTimerUI(timeLeft, totalSec, phase) {
    if (phase === "CHOOSING") {
      $("chooseTimerNum").textContent = toArabicDigits(timeLeft);
    } else if (phase === "DRAWING") {
      $("drawTimerNum").textContent = toArabicDigits(timeLeft);
      const circle = $("timerRingCircle");
      const wrap = $("drawTimerRingWrap");
      const circumference = 150.8;
      const ratio = totalSec > 0 ? Math.max(0, Math.min(1, timeLeft / totalSec)) : 0;
      circle.style.strokeDashoffset = String(circumference * (1 - ratio));

      const urgent = timeLeft <= 10 && timeLeft > 0;
      wrap.classList.toggle("urgent", urgent);
      if (urgent) {
        window.SpaceSound.playTick(true);
      }
    } else if (phase === "TURN_RESULT") {
      $("turnResultTimer").textContent = toArabicDigits(timeLeft);
    }
  }

  function appendChatMessage(msg) {
    const box = $("chatMessages");
    const div = document.createElement("div");

    if (msg.type === "system") {
      div.className = "chat-msg system";
      div.textContent = msg.text;
    } else if (msg.type === "correct") {
      div.className = "chat-msg correct";
      div.textContent = msg.text;
    } else if (msg.type === "close") {
      div.className = "chat-msg close";
      div.textContent = `✨ ${msg.text} (${msg.originalGuess})`;
    } else {
      div.className = "chat-msg";
      const author = document.createElement("span");
      author.className = "msg-author";
      author.textContent = `${msg.nickname}:`;
      const body = document.createElement("span");
      body.textContent = msg.text;
      div.appendChild(author);
      div.appendChild(body);
    }

    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function renderTurnResult(data) {
    const reasonMap = {
      bothGuessersCorrect: "🎉 خمّن الجميع الكلمة بنجاح!",
      timeUp: "⏰ انتهى وقت الرسم!",
    };
    $("turnResultReason").textContent = reasonMap[data.reason] || "انتهى الدور!";
    $("revealedWordText").textContent = data.secretWord;
    $("revealedCategoryText").textContent = data.category ? `الفئة: ${data.category}` : "";
    $("turnResultTimer").textContent = toArabicDigits(data.revealSec || 6);

    const list = $("turnPointsList");
    list.innerHTML = "";
    data.pointsBreakdown.forEach((p) => {
      const row = document.createElement("div");
      row.className = "turn-point-row";
      const roleIcon = p.isDrawer ? "🎨" : p.guessed ? "✅" : "—";
      const deltaClass = p.pointsEarned > 0 ? "points-delta" : "points-delta zero";
      const deltaText = p.pointsEarned > 0 ? `+${toArabicDigits(p.pointsEarned)}` : "٠";

      row.innerHTML = `
        <div class="player-info">
          <div class="score-avatar">${getAvatarSvg(p.avatar)}</div>
          <div>
            <div class="player-name">${escapeHtml(p.nickname)} ${roleIcon}</div>
            <div class="player-sub">المجموع: ${toArabicDigits(p.totalScore)} نقطة</div>
          </div>
        </div>
        <span class="${deltaClass}">${deltaText}</span>
      `;
      list.appendChild(row);
    });

    switchScreen("turn-result");
    setTimeout(() => {
      window.GameCanvas.renderHistoryToCanvas($("turnPreviewCanvas"), data.drawingHistory);
    }, 80);
  }

  function renderFinalResult(summary) {
    const { rankings, winners, isTie, highlights } = summary;

    if (isTie) {
      $("finalHeadline").textContent = "تعادل رائع بين الأبطال! 🤝✨";
      $("finalSubline").textContent = `الفائزون: ${winners.map((w) => w.nickname).join(" و ")}`;
    } else if (winners.length === 1) {
      $("finalHeadline").textContent = `🏆 الفائز: ${winners[0].nickname}!`;
      $("finalSubline").textContent = `برصيد ${toArabicDigits(winners[0].score)} نقطة سحرية ✨`;
    }

    // Visual podium order: [2nd, 1st, 3rd] for classic podium layout
    const podium = $("podiumContainer");
    podium.innerHTML = "";
    const visualOrder =
      rankings.length === 3 ? [rankings[1], rankings[0], rankings[2]] : rankings;

    visualOrder.forEach((p) => {
      const col = document.createElement("div");
      const visualRank = Math.min(3, p.rank);
      col.className = `podium-col rank-${visualRank}`;
      const medal = p.rank === 1 ? "🥇" : p.rank === 2 ? "🥈" : "🥉";

      col.innerHTML = `
        <div class="podium-avatar">${getAvatarSvg(p.avatar)}</div>
        <div class="podium-name">${escapeHtml(p.nickname)}</div>
        <div class="podium-score">${toArabicDigits(p.score)} نقطة</div>
        <div class="podium-pillar">${medal}</div>
      `;
      podium.appendChild(col);
    });

    // Stats cards
    const statsGrid = $("finalStatsGrid");
    statsGrid.innerHTML = "";
    const statItems = [];

    if (highlights.fastestGuesser) {
      statItems.push({
        label: "⚡ أسرع تخمين",
        val: `${highlights.fastestGuesser.nickname} (${toArabicDigits(highlights.fastestGuesser.value)} ث)`,
      });
    }
    if (highlights.bestDrawer) {
      statItems.push({
        label: "🎨 أفضل رسام",
        val: `${highlights.bestDrawer.nickname} (${toArabicDigits(highlights.bestDrawer.value)} نقطة)`,
      });
    }
    if (highlights.mostCorrect) {
      statItems.push({
        label: "🧠 أكثر تخمينات صحيحة",
        val: `${highlights.mostCorrect.nickname} (${toArabicDigits(highlights.mostCorrect.value)})`,
      });
    }

    if (statItems.length === 0) {
      statItems.push({
        label: "✨ مغامرة ممتعة",
        val: "جرّبوا جولة جديدة لتحطيم الأرقام!",
      });
    }

    statItems.forEach((item) => {
      const card = document.createElement("div");
      card.className = "stat-card";
      card.innerHTML = `
        <div class="stat-label">${escapeHtml(item.label)}</div>
        <div class="stat-val">${escapeHtml(item.val)}</div>
      `;
      statsGrid.appendChild(card);
    });

    switchScreen("final");
    window.SpaceSound.playWin();
    launchConfetti(110);
  }

  // ==================== SOCKET.IO WIRING ====================
  function initSocket() {
    const socket = io();
    state.socket = socket;

    socket.on("connect", () => {
      // Attempt automatic session restore after page refresh
      const saved = loadSession();
      if (saved && saved.roomCode && saved.token && !state.roomCode) {
        socket.emit(
          "reconnectPlayer",
          { roomCode: saved.roomCode, token: saved.token },
          (res) => {
            if (res && res.ok) {
              state.roomCode = res.roomCode;
              state.playerId = res.playerId;
              state.token = res.token;
              showToast("تمت استعادة جلستك تلقائياً ✨", "success");
            } else {
              clearSession();
            }
          }
        );
      }
    });

    socket.on("roomState", (rs) => {
      const prevCount = state.lastPlayerCount;
      state.roomState = rs;
      state.roomCode = rs.code;
      state.lastPlayerCount = rs.players.length;

      if (rs.players.length > prevCount && prevCount > 0) {
        window.SpaceSound.playJoin();
      }

      if (rs.state === "LOBBY") {
        renderLobby(rs);
        if (state.currentScreen !== "lobby") switchScreen("lobby");
      } else if (rs.state === "CHOOSING") {
        renderChoosingScreen(rs);
        if (state.currentScreen !== "choosing") switchScreen("choosing");
      } else if (rs.state === "DRAWING") {
        renderDrawingHUD(rs);
        if (state.currentScreen !== "drawing") switchScreen("drawing");
      }
    });

    socket.on("wordOptions", ({ options, chooseSec }) => {
      const container = $("wordCardsContainer");
      container.innerHTML = "";
      $("chooseTimerNum").textContent = toArabicDigits(chooseSec);

      options.forEach((opt, idx) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "word-choice-card";
        card.innerHTML = `
          <span class="word-choice-text">${escapeHtml(opt.word)}</span>
          <span class="word-choice-cat">${escapeHtml(opt.category)}</span>
        `;
        card.addEventListener("click", () => {
          if (state.busyAction) return;
          state.busyAction = true;
          socket.emit("chooseWord", { index: idx });
          setTimeout(() => { state.busyAction = false; }, 500);
        });
        container.appendChild(card);
      });
    });

    socket.on("turnStart", (data) => {
      $("chatMessages").innerHTML = "";
      if (data.autoPicked && data.drawerId === state.playerId) {
        showToast("تم اختيار الكلمة تلقائياً بعد انتهاء الوقت!", "info");
      }
      if (state.roomState) {
        state.roomState.secretWord = data.secretWord;
        state.roomState.secretCategory = data.category;
        state.roomState.hint = data.hint;
        renderDrawingHUD(state.roomState);
      }
      switchScreen("drawing");
    });

    socket.on("draw", (cmd) => {
      if (state.canvasCtrl) {
        state.canvasCtrl.applyRemoteCommand(cmd);
      }
    });

    socket.on("canvasState", ({ history }) => {
      if (state.canvasCtrl) {
        state.canvasCtrl.setHistory(history);
      }
    });

    socket.on("timer", ({ timeLeft, totalSec, phase }) => {
      updateTimerUI(timeLeft, totalSec, phase);
    });

    socket.on("hint", (hint) => {
      if (state.roomState && state.roomState.currentDrawerId !== state.playerId) {
        state.roomState.hint = hint;
        $("wordHintDisplay").textContent = hint.mask;
        $("wordLetterCount").textContent = `${toArabicDigits(hint.letterCount)} حروف`;
      }
    });

    socket.on("chat", (msg) => {
      appendChatMessage(msg);
    });

    socket.on("correctGuess", (payload) => {
      window.SpaceSound.playCorrect();
      launchConfetti(48);

      const orderLabel = payload.guessOrder === 1 ? "الأول" : "الثاني";
      appendChatMessage({
        type: "correct",
        text: `🎉 خمّن ${payload.nickname} الكلمة (${orderLabel}) وحصل على +${toArabicDigits(payload.pointsEarned)} نقطة!`,
      });

      if (payload.playerId === state.playerId) {
        showFloatingScore(`+${toArabicDigits(payload.pointsEarned)} ✨`);
      } else if (payload.drawerId === state.playerId) {
        showFloatingScore(`+${toArabicDigits(payload.drawerPointsEarned)} 🎨`);
      }
    });

    socket.on("turnEnd", (data) => {
      window.SpaceSound.playTurnEnd();
      renderTurnResult(data);
    });

    socket.on("gameOver", (summary) => {
      renderFinalResult(summary);
    });

    socket.on("errorMessage", ({ message }) => {
      showToast(message || "حدث خطأ غير متوقع", "error");
    });
  }

  // ==================== UI EVENT BINDINGS ====================
  function bindUIEvents() {
    // Pre-fill room code from URL (?room=XXXX)
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get("room");
    if (urlRoom) {
      $("roomCodeInput").value = urlRoom.trim().toUpperCase().slice(0, 5);
    }

    // Create Room
    $("btnCreateRoom").addEventListener("click", () => {
      if (state.busyAction) return;
      const nickname = $("nicknameInput").value.trim();
      if (nickname.length < 2 || nickname.length > 12) {
        showToast("يرجى إدخال اسم بين حرفين و١٢ حرفاً", "error");
        $("nicknameInput").focus();
        return;
      }

      state.busyAction = true;
      $("btnCreateRoom").disabled = true;
      window.SpaceSound.ensureContext();

      state.socket.emit(
        "createRoom",
        { nickname, avatar: state.selectedAvatar },
        (res) => {
          state.busyAction = false;
          $("btnCreateRoom").disabled = false;
          if (res && res.ok) {
            state.roomCode = res.roomCode;
            state.playerId = res.playerId;
            state.token = res.token;
            saveSession({ roomCode: res.roomCode, token: res.token });
            window.SpaceSound.playJoin();
          }
        }
      );
    });

    // Join Room
    $("btnJoinRoom").addEventListener("click", () => {
      if (state.busyAction) return;
      const nickname = $("nicknameInput").value.trim();
      const roomCode = $("roomCodeInput").value.trim().toUpperCase();

      if (nickname.length < 2 || nickname.length > 12) {
        showToast("يرجى إدخال اسم بين حرفين و١٢ حرفاً", "error");
        $("nicknameInput").focus();
        return;
      }
      if (!roomCode) {
        showToast("يرجى إدخال رمز الغرفة", "error");
        $("roomCodeInput").focus();
        return;
      }

      state.busyAction = true;
      $("btnJoinRoom").disabled = true;
      window.SpaceSound.ensureContext();

      state.socket.emit(
        "joinRoom",
        { roomCode, nickname, avatar: state.selectedAvatar },
        (res) => {
          state.busyAction = false;
          $("btnJoinRoom").disabled = false;
          if (res && res.ok) {
            state.roomCode = res.roomCode;
            state.playerId = res.playerId;
            state.token = res.token;
            saveSession({ roomCode: res.roomCode, token: res.token });
            window.SpaceSound.playJoin();
          }
        }
      );
    });

    // Copy Invite Link
    $("btnCopyInvite").addEventListener("click", async () => {
      if (!state.roomCode) return;
      const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(state.roomCode)}`;
      try {
        await navigator.clipboard.writeText(inviteUrl);
        showToast("تم نسخ رابط الدعوة! أرسله لصديقيك 🔗✨", "success");
      } catch (_err) {
        showToast(`رمز الغرفة: ${state.roomCode}`, "info");
      }
    });

    // Ready Toggle
    $("btnReadyToggle").addEventListener("click", () => {
      if (!state.roomState) return;
      const me = state.roomState.players.find((p) => p.id === state.playerId);
      if (!me) return;
      state.socket.emit("setReady", { ready: !me.ready });
    });

    // Start Game
    $("btnStartGame").addEventListener("click", () => {
      if (state.busyAction) return;
      state.busyAction = true;
      state.socket.emit("startGame");
      setTimeout(() => { state.busyAction = false; }, 600);
    });

    // Host settings chips
    document.querySelectorAll("#settingRounds .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.socket.emit("updateSettings", { rounds: Number(btn.dataset.rounds) });
      });
    });
    document.querySelectorAll("#settingDrawTime .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.socket.emit("updateSettings", { drawTime: Number(btn.dataset.time) });
      });
    });
    document.querySelectorAll("#settingCategory .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.socket.emit("updateSettings", { category: btn.dataset.category });
      });
    });

    // Drawing toolbar
    document.querySelectorAll(".tool-btn[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!state.canvasCtrl) return;
        state.canvasCtrl.setTool(btn.dataset.tool);
        document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    document.querySelectorAll(".size-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!state.canvasCtrl) return;
        state.canvasCtrl.setSize(Number(btn.dataset.size));
        document.querySelectorAll(".size-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    $("btnUndo").addEventListener("click", () => {
      state.socket.emit("undo");
    });

    $("btnClear").addEventListener("click", () => {
      state.socket.emit("clear");
    });

    // Guess form
    $("guessForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = $("guessInput");
      const text = input.value.trim();
      if (!text) return;
      state.socket.emit("guess", { text });
      input.value = "";
    });

    // Keep guess input visible when mobile keyboard opens
    $("guessInput").addEventListener("focus", () => {
      setTimeout(() => {
        $("guessForm").scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 250);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => {
        if (document.activeElement === $("guessInput")) {
          $("guessForm").scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }

    // Play Again & Back Home
    $("btnPlayAgain").addEventListener("click", () => {
      if (state.busyAction) return;
      state.busyAction = true;
      state.socket.emit("playAgain");
      setTimeout(() => { state.busyAction = false; }, 600);
    });

    $("btnBackHome").addEventListener("click", () => {
      leaveRoomNow();
    });

    // Modals
    $("btnHowToPlay").addEventListener("click", () => {
      $("modalHowToPlay").classList.remove("hidden");
    });

    $("btnOpenSettings").addEventListener("click", () => {
      $("modalSettings").classList.remove("hidden");
    });

    $("btnRequestLeave").addEventListener("click", () => {
      $("modalSettings").classList.add("hidden");
      $("modalLeaveConfirm").classList.remove("hidden");
    });

    $("btnConfirmLeave").addEventListener("click", () => {
      $("modalLeaveConfirm").classList.add("hidden");
      leaveRoomNow();
    });

    document.querySelectorAll(".close-modal").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.close;
        if (targetId) $(targetId).classList.add("hidden");
      });
    });

    // Sound & Music Toggles
    const syncSoundIcon = () => {
      const enabled = $("toggleSound").checked;
      $("btnQuickSound").textContent = enabled ? "🔊" : "🔇";
      window.SpaceSound.setSfxEnabled(enabled);
    };

    $("toggleSound").addEventListener("change", syncSoundIcon);
    $("btnQuickSound").addEventListener("click", () => {
      $("toggleSound").checked = !$("toggleSound").checked;
      syncSoundIcon();
    });

    $("toggleMusic").addEventListener("change", () => {
      window.SpaceSound.setMusicEnabled($("toggleMusic").checked);
    });
  }

  function leaveRoomNow() {
    if (state.socket && state.roomCode) {
      state.socket.emit("leaveRoom");
    }
    clearSession();
    state.roomCode = null;
    state.playerId = null;
    state.token = null;
    state.roomState = null;
    state.lastPlayerCount = 0;
    // Remove ?room= from address bar cleanly
    if (window.location.search) {
      window.history.replaceState({}, "", "/");
    }
    switchScreen("home");
  }

  // ==================== BOOTSTRAP ====================
  document.addEventListener("DOMContentLoaded", () => {
    initStarfield();
    renderAvatarPicker();
    renderColorPalette();

    state.canvasCtrl = new window.GameCanvas.DrawingCanvasController(
      $("drawCanvas"),
      (cmd) => {
        if (state.socket) {
          state.socket.emit("draw", cmd);
        }
      }
    );

    initSocket();
    bindUIEvents();
  });
})();
