(function () {
  "use strict";

  var LS_KEY = "gps_birthday_wishes_v1";
  var MAX_ITEMS = 50;
  var MAX_TEXT = 2000;
  var MAX_NAME = 40;

  var CELEBRATE_COOLDOWN_MS = 1200;
  var GAME_DURATION_SEC = 45;
  var GAME_SPAWN_MS = 720;

  var wishName = document.getElementById("wishName");
  var wishText = document.getElementById("wishText");
  var wishSave = document.getElementById("wishSave");
  var wishList = document.getElementById("wishList");
  var wishEmpty = document.getElementById("wishEmpty");
  var wishMsg = document.getElementById("wishMsg");
  var wishClearAll = document.getElementById("wishClearAll");

  var celebrateBtn = document.getElementById("celebrateBtn");
  var confettiLayer = document.getElementById("confettiLayer");

  var gameCanvas = document.getElementById("gameCanvas");
  var gameStartBtn = document.getElementById("gameStartBtn");
  var gameScoreEl = document.getElementById("gameScore");
  var gameTimerEl = document.getElementById("gameTimer");
  var gameMsg = document.getElementById("gameMsg");
  var gameFrame = document.getElementById("gameFrame");

  var lastCelebrate = 0;
  var confettiRaf = null;
  var confettiParticles = [];

  var gameRunning = false;
  var gameScore = 0;
  var gameTimeLeft = 0;
  var gameRaf = null;
  var gameSpawnTimer = null;
  var gameTickTimer = null;
  var gameHearts = [];
  var basketX = 0;
  var basketW = 72;
  var basketH = 16;
  var keys = { left: false, right: false };
  var gameW = 480;
  var gameH = 270;

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function uid() {
    return (
      Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
    );
  }

  function loadWishes() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveWishes(list) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list));
    } catch (e) {
      showWishMsg("保存失败：浏览器存储不可用或已满");
    }
  }

  function showWishMsg(text) {
    if (!wishMsg) return;
    wishMsg.textContent = text || "";
  }

  function formatTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      return (
        d.getFullYear() +
        "-" +
        pad(d.getMonth() + 1) +
        "-" +
        pad(d.getDate()) +
        " " +
        pad(d.getHours()) +
        ":" +
        pad(d.getMinutes())
      );
    } catch (e) {
      return "";
    }
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function renderWishes() {
    if (!wishList || !wishEmpty) return;
    var list = loadWishes();
    wishList.innerHTML = "";
    if (list.length === 0) {
      wishEmpty.hidden = false;
      return;
    }
    wishEmpty.hidden = true;
    list
      .slice()
      .sort(function (a, b) {
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      })
      .forEach(function (w) {
        var li = document.createElement("li");
        li.className = "b-wish";
        li.setAttribute("data-id", w.id);

        var head = document.createElement("div");
        head.className = "b-wish-head";
        var nameSpan = document.createElement("span");
        nameSpan.className = "b-wish-name";
        nameSpan.textContent = (w.name && w.name.trim()) || "匿名";
        var timeSpan = document.createElement("span");
        timeSpan.textContent = formatTime(w.createdAt);
        var del = document.createElement("button");
        del.type = "button";
        del.className = "b-btn b-btn--mini";
        del.setAttribute("data-del-id", w.id);
        del.textContent = "删除";
        head.appendChild(nameSpan);
        head.appendChild(timeSpan);
        head.appendChild(del);

        var p = document.createElement("p");
        p.className = "b-wish-text";
        p.textContent = w.text || "";

        li.appendChild(head);
        li.appendChild(p);
        wishList.appendChild(li);
      });
  }

  function onSaveWish() {
    var name = wishName ? wishName.value.trim().slice(0, MAX_NAME) : "";
    var text = wishText ? wishText.value.trim() : "";
    if (!text) {
      showWishMsg("请先写一句祝福语～");
      if (wishText) wishText.focus();
      return;
    }
    var list = loadWishes();
    if (list.length >= MAX_ITEMS) {
      showWishMsg("祝福条数已达上限（" + MAX_ITEMS + "），可删除旧的后再试");
      return;
    }
    list.push({
      id: uid(),
      name: name,
      text: text.slice(0, MAX_TEXT),
      createdAt: new Date().toISOString(),
    });
    saveWishes(list);
    if (wishText) wishText.value = "";
    renderWishes();
    if (!prefersReducedMotion()) {
      burstConfetti(0.45);
      showWishMsg("已保存，要不要再写一条？");
    } else {
      showWishMsg("已保存。（减少动效模式未播放撒花）");
    }
  }

  if (wishSave) wishSave.addEventListener("click", onSaveWish);

  if (wishList) {
    wishList.addEventListener("click", function (e) {
      var t = e.target;
      var btn = t && t.closest ? t.closest("button[data-del-id]") : null;
      if (!btn) return;
      var id = btn.getAttribute("data-del-id");
      var list = loadWishes().filter(function (x) {
        return x.id !== id;
      });
      saveWishes(list);
      renderWishes();
      showWishMsg("已删除一条祝福");
    });
  }

  if (wishClearAll) {
    wishClearAll.addEventListener("click", function () {
      if (
        !confirm(
          "确定清空本机保存的全部祝福吗？此操作不可恢复。"
        )
      ) {
        return;
      }
      saveWishes([]);
      renderWishes();
      showWishMsg("已清空祝福墙");
    });
  }

  function resizeConfettiCanvas() {
    if (!confettiLayer) return;
    var dpr = window.devicePixelRatio || 1;
    var w = window.innerWidth;
    var h = window.innerHeight;
    confettiLayer.width = Math.floor(w * dpr);
    confettiLayer.height = Math.floor(h * dpr);
    confettiLayer.style.width = w + "px";
    confettiLayer.style.height = h + "px";
    var ctx = confettiLayer.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burstConfetti(strength) {
    if (!confettiLayer) return;
    var ctx = confettiLayer.getContext("2d");
    if (!ctx) return;
    resizeConfettiCanvas();
    var w = window.innerWidth;
    var h = window.innerHeight;
    var n = Math.floor(48 + (strength || 1) * 80);
    if (prefersReducedMotion()) n = 12;
    confettiParticles = [];
    var colors = [
      "#f472b6",
      "#fb7185",
      "#fbbf24",
      "#a855f7",
      "#38bdf8",
      "#4ade80",
      "#fff",
    ];
    for (var i = 0; i < n; i++) {
      confettiParticles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * h * 0.4,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 2 + Math.random() * 4,
        r: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.35,
        color: colors[(Math.random() * colors.length) | 0],
        life: 1,
      });
    }

    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    var start = performance.now();
    function frame(now) {
      var elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      var alive = false;
      for (var j = 0; j < confettiParticles.length; j++) {
        var p = confettiParticles[j];
        if (p.life <= 0) continue;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vr;
        p.life = 1 - elapsed / 2800;
        if (p.y > h + 40) p.life = 0;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
        ctx.restore();
      }
      if (alive && elapsed < 3200) {
        confettiRaf = requestAnimationFrame(frame);
      } else {
        confettiRaf = null;
        ctx.clearRect(0, 0, w, h);
      }
    }
    confettiRaf = requestAnimationFrame(frame);
  }

  if (celebrateBtn) {
    celebrateBtn.addEventListener("click", function () {
      var now = Date.now();
      if (now - lastCelebrate < CELEBRATE_COOLDOWN_MS) return;
      lastCelebrate = now;
      burstConfetti(prefersReducedMotion() ? 0.12 : 1);
    });
  }

  window.addEventListener("resize", function () {
    if (confettiRaf) resizeConfettiCanvas();
  });

  function syncGameSize() {
    if (!gameCanvas || !gameFrame) return;
    var rect = gameFrame.getBoundingClientRect();
    var w = Math.min(480, Math.max(280, rect.width));
    gameW = w;
    gameH = Math.round((w * 9) / 16);
    gameCanvas.width = gameW;
    gameCanvas.height = gameH;
    basketX = gameW / 2 - basketW / 2;
  }

  function drawGame() {
    if (!gameCanvas) return;
    var ctx = gameCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, gameW, gameH);
    var grd = ctx.createLinearGradient(0, 0, 0, gameH);
    grd.addColorStop(0, "#fff5fb");
    grd.addColorStop(1, "#ffd6ec");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, gameW, gameH);

    for (var i = 0; i < gameHearts.length; i++) {
      var h = gameHearts[i];
      ctx.save();
      var fs = Math.max(14, Math.round(h.r * 2));
      ctx.font = "bold " + fs + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ec4899";
      ctx.strokeStyle = "#fce7f3";
      ctx.lineWidth = 3;
      ctx.strokeText("\u2665", h.x, h.y);
      ctx.fillText("\u2665", h.x, h.y);
      ctx.restore();
    }

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 2;
    var bx = basketX;
    var by = gameH - basketH - 8;
    ctx.fillRect(bx, by, basketW, basketH);
    ctx.strokeRect(bx, by, basketW, basketH);
  }

  function gameLoop() {
    if (!gameRunning) return;
    var speed = prefersReducedMotion() ? 2.2 : 3.2;
    if (keys.left) basketX -= speed;
    if (keys.right) basketX += speed;
    basketX = Math.max(8, Math.min(gameW - basketW - 8, basketX));

    var by = gameH - basketH - 8;
    for (var i = gameHearts.length - 1; i >= 0; i--) {
      var h = gameHearts[i];
      h.y += h.vy;
      if (h.y > gameH + 20) {
        gameHearts.splice(i, 1);
        continue;
      }
      if (
        h.y + h.r >= by &&
        h.y - h.r <= by + basketH &&
        h.x > basketX - h.r &&
        h.x < basketX + basketW + h.r
      ) {
        gameHearts.splice(i, 1);
        gameScore += 1;
        if (gameScoreEl) gameScoreEl.textContent = String(gameScore);
      }
    }

    drawGame();
    gameRaf = requestAnimationFrame(gameLoop);
  }

  function spawnHeart() {
    if (!gameRunning) return;
    gameHearts.push({
      x: 24 + Math.random() * (gameW - 48),
      y: -16,
      vy: 2.2 + Math.random() * 1.8,
      r: 9 + Math.random() * 4,
    });
  }

  function endGame() {
    gameRunning = false;
    keys.left = false;
    keys.right = false;
    if (gameSpawnTimer) clearInterval(gameSpawnTimer);
    if (gameTickTimer) clearInterval(gameTickTimer);
    if (gameRaf) cancelAnimationFrame(gameRaf);
    gameRaf = null;
    gameHearts = [];
    if (gameStartBtn) gameStartBtn.disabled = false;
    if (gameMsg) {
      gameMsg.textContent =
        "本局结束 · 得分 " + gameScore + " · 再试一次？";
    }
    drawGame();
  }

  function tickTimer() {
    if (!gameRunning) return;
    gameTimeLeft -= 1;
    if (gameTimerEl) gameTimerEl.textContent = String(Math.max(0, gameTimeLeft));
    if (gameTimeLeft <= 0) endGame();
  }

  function startGame() {
    syncGameSize();
    gameRunning = true;
    gameScore = 0;
    gameTimeLeft = GAME_DURATION_SEC;
    gameHearts = [];
    if (gameScoreEl) gameScoreEl.textContent = "0";
    if (gameTimerEl) gameTimerEl.textContent = String(GAME_DURATION_SEC);
    if (gameMsg) gameMsg.textContent = "开始接住爱心吧～";
    if (gameStartBtn) gameStartBtn.disabled = true;
    basketX = gameW / 2 - basketW / 2;

    if (gameSpawnTimer) clearInterval(gameSpawnTimer);
    gameSpawnTimer = setInterval(spawnHeart, GAME_SPAWN_MS);
    if (gameTickTimer) clearInterval(gameTickTimer);
    gameTickTimer = setInterval(tickTimer, 1000);

    if (gameRaf) cancelAnimationFrame(gameRaf);
    gameRaf = requestAnimationFrame(gameLoop);
  }

  if (gameStartBtn) {
    gameStartBtn.addEventListener("click", function () {
      if (gameRunning) return;
      startGame();
    });
  }

  window.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      keys.left = true;
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      keys.right = true;
    }
  });

  window.addEventListener("keyup", function (e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      keys.left = false;
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      keys.right = false;
    }
  });

  if (gameFrame) {
    gameFrame.addEventListener(
      "pointermove",
      function (e) {
        if (!gameRunning) return;
        var r = gameFrame.getBoundingClientRect();
        var x = e.clientX - r.left;
        basketX = x - basketW / 2;
        basketX = Math.max(8, Math.min(gameW - basketW - 8, basketX));
      },
      { passive: true }
    );
  }

  window.addEventListener("resize", function () {
    if (gameCanvas) syncGameSize();
    if (!gameRunning && gameCanvas) drawGame();
  });

  syncGameSize();
  drawGame();

  renderWishes();
})();
