// เอ็นจินเกมหลัก นิราศภูเขาทอง: ล่องเรือผจญภัย
(() => {
  const CFG = window.GAME_CONFIG;
  const stages = window.GAME_STAGES.map((s) => ({ ...s, done: false, correct: false }));

  const gameRoot = document.getElementById("game");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");

  let W = 0;
  let H = 0;
  let DPR = 1;
  let vp = { device: "desktop", input: "mouse", scale: 1, riverRatio: 0.68, camLead: 0.28 };

  function detectViewportProfile() {
    const isTouch =
      window.matchMedia("(pointer: coarse)").matches ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
    const isLandscape = W > H;
    let device = "desktop";
    let scale = 1;
    let riverRatio = 0.68;
    let camLead = 0.28;

    if (H <= 540 && isLandscape) {
      device = "mobile-landscape";
      scale = Math.max(0.68, Math.min(0.84, H / 520));
      riverRatio = 0.72;
      camLead = 0.26;
    } else if (W <= 767 && !isLandscape) {
      device = "mobile-portrait";
      scale = Math.max(0.66, Math.min(0.84, W / 480));
      riverRatio = 0.67;
      camLead = 0.34;
    } else if (W <= 1180 || isTouch) {
      device = "tablet";
      scale = Math.max(0.82, Math.min(1, Math.min(W, H) / 760));
      riverRatio = 0.68;
      camLead = 0.3;
    }

    vp = { device, input: isTouch ? "touch" : "mouse", scale, riverRatio, camLead };
    gameRoot.dataset.device = vp.device;
    gameRoot.dataset.input = vp.input;
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const vv = window.visualViewport;
    W = Math.round(canvas.clientWidth || (vv ? vv.width : window.innerWidth));
    H = Math.round(canvas.clientHeight || (vv ? vv.height : window.innerHeight));
    canvas.width = Math.max(1, Math.floor(W * DPR));
    canvas.height = Math.max(1, Math.floor(H * DPR));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    detectViewportProfile();
  }

  const handleViewportChange = () => {
    resize();
    setTimeout(updateMapMetrics, 60);
  };
  window.addEventListener("resize", handleViewportChange);
  window.addEventListener("orientationchange", () => setTimeout(handleViewportChange, 180));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", handleViewportChange);
  }
  resize();

  const worldW = stages[stages.length - 1].x + 680;
  const riverY = () => H * vp.riverRatio;

  const player = { x: 150, y: 0, vy: 0, onWater: true, dir: 1, hitCool: 0 };
  const keys = {};
  let cam = 0;
  let score = 0;
  let lotus = 0;
  let totalLotusCollected = 0;
  let life = CFG.INITIAL_LIFE;
  let combo = 0;
  let maxCombo = 0;
  let goldChestsOpened = 0;
  let bossesCleared = 0;
  let bossesDone = {};
  let hasShield = false;
  let boostUntil = 0;
  let selectedSkin = "maad";
  let elapsedSec = 0;
  let timerHandle = null;
  let currentStage = null;
  let currentQuestionStage = null;
  let locked = false;
  let started = false;
  let gameEnded = false;
  let selectedChoice = -1;
  let currentShuffledChoices = [];
  let currentCorrectIdx = 0;
  let currentCardVerse = "";
  let studentInfo = { name: "", room: "", no: "" };
  let finalResult = null;
  let loopStarted = false;
  const SAVE_KEY = "nirat_boat_save_v1";
  const UNLOCK_KEY = "nirat_boat_unlocks_v1";

  function isExamMode() {
    return !!CFG.BOAT_EXAM_MODE;
  }

  function getExamLimitSec() {
    return Math.max(1, Number(CFG.BOAT_EXAM_TIME_MIN || 15)) * 60;
  }

  function formatTimeMMSS(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function isHongUnlocked() {
    try {
      const raw = JSON.parse(localStorage.getItem(UNLOCK_KEY) || "{}");
      return !!raw.hong || totalLotusCollected >= 15;
    } catch (_) {
      return totalLotusCollected >= 15;
    }
  }

  function unlockHongSkin() {
    try {
      const raw = JSON.parse(localStorage.getItem(UNLOCK_KEY) || "{}");
      if (!raw.hong) {
        raw.hong = true;
        localStorage.setItem(UNLOCK_KEY, JSON.stringify(raw));
        toast("👑 ปลดล็อกสกินใหม่: เรือสุพรรณหงส์ทอง! (สลับใช้ทันที)");
        selectedSkin = "hong";
        renderSkinPicker();
      }
    } catch (_) {}
  }

  function getComboInfo(c) {
    if (c >= 10) return { level: 3, bonus: 15, speedMult: 1.35, title: "จอมกวีเจ้าพระยา" };
    if (c >= 5) return { level: 2, bonus: 10, speedMult: 1.25, title: "ศิษย์เอกสุนทรภู่" };
    if (c >= 3) return { level: 1, bonus: 5, speedMult: 1.15, title: "นักกลอนรุ่นใหม่" };
    return { level: 0, bonus: 0, speedMult: 1, title: "" };
  }

  // ลำดับข้อคำถามสำหรับโหมดสอบจริง (สุ่มลำดับข้อคำถามไม่ให้เหมือนกันทุกเครื่อง)
  const examQuestionIdxMap = stages.map((_, i) => i);
  for (let i = examQuestionIdxMap.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [examQuestionIdxMap[i], examQuestionIdxMap[j]] = [examQuestionIdxMap[j], examQuestionIdxMap[i]];
  }

  // กระจายตำแหน่งคำตอบที่ถูก ก(0), ข(1), ค(2), ง(3) ให้เท่าๆ กันครบทุกด่าน (7, 7, 6, 6 = 26 ด่าน) และสุ่มลำดับใหม่ทุกรอบ
  function createBalancedAnswerSlots(count) {
    const slots = [];
    for (let i = 0; i < count; i++) {
      slots.push(i % 4);
    }
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    return slots;
  }
  const stageTargetAnsSlot = createBalancedAnswerSlots(stages.length);

  function saveProgress() {
    if (!started || gameEnded || !studentInfo.name) return;
    try {
      const payload = {
        studentInfo,
        playerX: Math.round(player.x),
        score,
        lotus,
        totalLotusCollected,
        life,
        combo,
        maxCombo,
        goldChestsOpened,
        bossesCleared,
        bossesDone,
        hasShield,
        selectedSkin,
        elapsedSec,
        stagesDone: stages.map((s) => !!s.done),
        stagesCorrect: stages.map((s) => !!s.correct),
        lotusGot: lotusItems.map((it) => !!it.got),
        chestsOpened: cardChests.map((c) => !!c.opened),
        powersGot: powerItems.map((p) => !!p.got),
        savedAt: Date.now(),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function clearSavedProgress() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (_) {}
  }

  function loadSavedProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  // กระจายดอกบัว 72 ดอกตามแนวแม่น้ำ
  const lotusHeights = [
    -112, -45, -82, 16, -132, -64, -24, -104, 8, -90, -50, -120, -12, -74, -136, -34,
    -100, 12, -56, -116, -24, -86, -128, -42, -6, -96, -66, -124, -20, -80, -110, -36,
  ];
  const lotusItems = Array.from({ length: CFG.LOTUS_COUNT }, (_, i) => ({
    x: 420 + i * ((worldW - 920) / Math.max(1, CFG.LOTUS_COUNT - 1)),
    y: lotusHeights[i % lotusHeights.length],
    got: false,
  }));

  // อุปสรรคในแม่น้ำ 5 แบบ (หิน, หญ้า, ขอนไม้, จระเข้, คลื่นเรือสำเภา) วางห่างจุดด่านคำถาม
  const obstacleTypes = ["rock", "croc", "log", "wave", "grass"];
  const obstacleXs = [900, 1950, 3500, 5050, 6620, 8680, 10260, 11840, 12840];
  const obstacles = obstacleXs.map((x, i) => ({
    x,
    type: obstacleTypes[i % obstacleTypes.length],
  }));

  // ไอเทมพิเศษในแม่น้ำ: พายทอง (เร่งความเร็ว 6 วิ) และ โล่ดอกบัว (กันชนอุปสรรค 1 ครั้ง)
  const powerItems = [
    { x: 1620, y: -96, kind: "shield", got: false },
    { x: 3020, y: -102, kind: "paddle", got: false },
    { x: 4560, y: -94, kind: "shield", got: false },
    { x: 6120, y: -104, kind: "paddle", got: false },
    { x: 7680, y: -96, kind: "shield", got: false },
    { x: 9220, y: -102, kind: "paddle", got: false },
    { x: 10800, y: -96, kind: "shield", got: false },
    { x: 12220, y: -104, kind: "paddle", got: false },
  ];

  // หีบการ์ดสุ่มเหตุการณ์ (การ์ดทอง สมถวิล ยินดีชุลีกร / การ์ดดำ ตกอับ อัปประมาณ)
  const cardChests = [
    { x: 1430, y: -92, kind: "gold", opened: false },
    { x: 2470, y: -12, kind: "black", opened: false },
    { x: 3990, y: -98, kind: "gold", opened: false },
    { x: 5590, y: -14, kind: "black", opened: false },
    { x: 7150, y: -96, kind: "gold", opened: false },
    { x: 8190, y: -14, kind: "black", opened: false },
    { x: 9750, y: -96, kind: "gold", opened: false },
    { x: 11310, y: -14, kind: "black", opened: false },
    { x: 12350, y: -96, kind: "gold", opened: false },
    { x: 13390, y: -92, kind: "gold", opened: false },
  ];

  function openFateCard(kind) {
    if (!window.BOARD_DATA) return;
    const pool = kind === "gold" ? window.BOARD_DATA.GOLD_CARDS : window.BOARD_DATA.BLACK_CARDS;
    const card = pool[Math.floor(Math.random() * pool.length)];
    const eff = card.boat || {};

    locked = true;
    const box = document.getElementById("fateCardBox");
    box.className = `card fateCard ${kind}`;
    document.getElementById("cardModalBadge").textContent =
      kind === "gold" ? "✨ การ์ดสมถวิล ยินดีชุลีกร ✨" : "⚡ การ์ดตกอับ อัปประมาณ ⚡";
    const cardImg = document.getElementById("cardModalImg");
    if (cardImg && window.GameArt) {
      const themeMap = {
        G01: "relic", G04: "market", G05: "fishery", G06: "lotusTown", G07: "temple",
        G10: "kathin", G11: "house", G12: "monVillage", G13: "chedi", G16: "raft",
        G18: "betel", G25: "chedi", B02: "distillery", B04: "palm", B06: "figTree",
        B07: "kapok", B08: "riverbank", B09: "market", B13: "palace", B16: "robber",
      };
      const theme = themeMap[card.id] || (kind === "gold" ? "goldCard" : "blackCard");
      cardImg.src = window.GameArt.getLandmarkDataUri(theme).uri;
    }
    document.getElementById("cardModalTitle").textContent =
      kind === "gold" ? `โชคดี! (${card.id})` : `ระวังเคราะห์! (${card.id})`;
    document.getElementById("cardModalVerse").textContent = card.verse;
    currentCardVerse = card.verse;
    document.getElementById("cardModalDesc").textContent = card.text;

    const parts = [];
    if (eff.score) {
      score = Math.max(0, score + eff.score);
      parts.push(eff.score > 0 ? `⭐ คะแนน +${eff.score}` : `⭐ คะแนน ${eff.score}`);
    }
    if (eff.lotus) {
      lotus += eff.lotus;
      totalLotusCollected += eff.lotus;
      parts.push(`🪷 ดอกบัว +${eff.lotus}`);
    }
    if (eff.life) {
      if (eff.life > 0) {
        life = Math.min(CFG.MAX_LIFE, life + eff.life);
        parts.push(`❤️ ชีวิต +${eff.life}`);
      } else {
        life = CFG.ALLOW_GAME_OVER_ON_WRONG_ANSWER ? Math.max(0, life + eff.life) : Math.max(1, life + eff.life);
        parts.push(`💔 ชีวิต ${eff.life}`);
      }
    }
    if (eff.pushBack) {
      player.x = Math.max(80, player.x - eff.pushBack);
      parts.push("⏪ เรือถูกพัดถอยหลัง");
    }

    document.getElementById("cardModalEffect").textContent =
      parts.length ? `ผลที่ได้รับ: ${parts.join("  •  ")}` : "เดินทางต่อไปอย่างระมัดระวัง";

    if (kind === "gold") goldChestsOpened++;
    window.GameAudio.playFx(kind === "gold" ? "win" : "bad");
    updateHud();
    saveProgress();
    document.getElementById("cardModal").style.display = "flex";
  }

  function toast(text) {
    const el = document.getElementById("toast");
    el.textContent = text;
    el.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.style.display = "none";
    }, 1700);
  }

  function renderSkinPicker() {
    const wrap = document.getElementById("boatSkinPicker");
    if (!wrap || !window.BOAT_SKINS) return;
    const hongOpen = isHongUnlocked();
    wrap.innerHTML = window.BOAT_SKINS.map((sk) => {
      const lockedSkin = sk.id === "hong" && !hongOpen;
      const active = selectedSkin === sk.id;
      return `
        <button type="button" class="skinBtn ${active ? "active" : ""} ${lockedSkin ? "locked" : ""}" data-skin="${sk.id}">
          <span class="skinBtnIcon">${sk.icon}</span>
          <span class="skinBtnName">${sk.name}</span>
          <span class="skinBtnSub">${lockedSkin ? "🔒 บัว 15 ดอก" : active ? "✓ เลือกอยู่" : "เลือกใช้"}</span>
        </button>
      `;
    }).join("");
    wrap.querySelectorAll(".skinBtn").forEach((btn) => {
      btn.onclick = () => {
        const sid = btn.dataset.skin;
        if (sid === "hong" && !isHongUnlocked()) {
          toast("🔒 เก็บดอกบัวสะสมครบ 15 ดอก เพื่อปลดล็อกเรือสุพรรณหงส์ทอง!");
          return;
        }
        selectedSkin = sid;
        renderSkinPicker();
      };
    });
  }

  function refreshExamUi() {
    const exam = isExamMode();
    const pill = document.getElementById("examPill");
    const notice = document.getElementById("examStartNotice");
    const timerLbl = document.getElementById("timerLabel");
    if (pill) pill.style.display = exam ? "inline-flex" : "none";
    if (timerLbl) timerLbl.textContent = exam ? "⏳ เหลือเวลา" : "⏱️ เวลา";
    if (notice) {
      if (exam) {
        notice.style.display = "block";
        notice.innerHTML = `📝 <b>โหมดสอบจริงเปิดใช้งานโดยคุณครู</b><br>• จับเวลาจำกัด <b>${CFG.BOAT_EXAM_TIME_MIN || 15} นาที</b> • สุ่มลำดับข้อคำถาม • ซ่อนเฉลยระหว่างทำข้อสอบ`;
      } else {
        notice.style.display = "none";
      }
    }
    updateTimerDisplay();
  }

  function updateTimerDisplay() {
    const el = document.getElementById("timerText");
    if (!el) return;
    if (isExamMode()) {
      const remain = Math.max(0, getExamLimitSec() - elapsedSec);
      el.textContent = formatTimeMMSS(remain);
      el.style.color = remain <= 60 ? "#dc2626" : "";
    } else {
      el.textContent = formatTimeMMSS(elapsedSec);
      el.style.color = "";
    }
  }

  function startTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      if (!started || gameEnded) return;
      elapsedSec++;
      updateTimerDisplay();
      if (isExamMode() && elapsedSec >= getExamLimitSec()) {
        toast("⏰ หมดเวลาสอบแล้ว! กำลังสรุปผลคะแนน...");
        endGame("time_up");
      }
    }, 1000);
  }

  function initStaticUi() {
    document.getElementById("lotusIconTop").src = window.GameArt.lotusDataUri;
    document.getElementById("startLotus").src = window.GameArt.lotusDataUri;
    document.getElementById("lotusGoalText").textContent = CFG.LOTUS_FOR_EXTRA_LIFE;
    document.getElementById("lotusGoalText2").textContent = CFG.LOTUS_FOR_EXTRA_LIFE;
    document.getElementById("lotusGoalHint").textContent = CFG.LOTUS_FOR_EXTRA_LIFE;
    renderSkinPicker();
    refreshExamUi();

    const hintEl = document.getElementById("sheetConfigStatus");
    if ((CFG.GOOGLE_SCRIPT_URL || "").trim()) {
      hintEl.textContent = "✅ เชื่อมต่อระบบบันทึกคะแนน Google Sheet พร้อมใช้งาน";
    } else {
      hintEl.textContent = "ℹ️ โหมดทดลองเล่น (ยังไม่ได้ใส่ GOOGLE_SCRIPT_URL ใน js/config.js)";
    }
  }

  function buildMap() {
    const row = document.getElementById("mapRow");
    row.innerHTML = "";
    stages.forEach((s, i) => {
      const art = window.GameArt.getLandmarkDataUri(s.iconTheme);
      const div = document.createElement("div");
      div.className = "mapitem";
      div.innerHTML = `
        <img src="${art.uri}" alt="${s.name}">
        <span class="mapName" title="${s.name}">${s.name}</span>
        <div class="dot" id="dot${i}">${i + 1}</div>
      `;
      row.appendChild(div);
    });
    requestAnimationFrame(updateMapMetrics);
  }

  function updateMapMetrics() {
    const row = document.getElementById("mapRow");
    const map = document.getElementById("mapBox");
    const first = row.querySelector(".mapitem");
    const itemW = first ? first.getBoundingClientRect().width : 82;
    const trackLeft = itemW / 2;
    const trackWidth = Math.max(0, row.scrollWidth - itemW);
    map.style.setProperty("--track-left", trackLeft + "px");
    map.style.setProperty("--track-width", trackWidth + "px");
  }

  function updateHud() {
    document.getElementById("scoreText").textContent = score;
    document.getElementById("lotusText").textContent = lotus;
    document.getElementById("lotusText2").textContent = lotus;

    const hearts = "❤️".repeat(Math.max(0, life));
    const emptyHearts = "♡".repeat(Math.max(0, CFG.INITIAL_LIFE - life));
    document.getElementById("lifeText").textContent = hearts + emptyHearts;

    const pctLotus = Math.min(100, (lotus / CFG.LOTUS_FOR_EXTRA_LIFE) * 100);
    document.getElementById("lotusBar").style.width = pctLotus + "%";
    document.getElementById("exchangeBtn").disabled =
      lotus < CFG.LOTUS_FOR_EXTRA_LIFE || life >= CFG.MAX_LIFE;

    // แสดงป้ายคอมโบและบัฟไอเทม
    const comboEl = document.getElementById("comboPill");
    if (comboEl) {
      if (CFG.BOAT_ENABLE_COMBO !== false && combo >= 2) {
        const ci = getComboInfo(combo);
        comboEl.style.display = "inline-flex";
        comboEl.textContent = ci.title ? `🔥 x${combo} • ${ci.title}` : `🔥 คอมโบ x${combo}`;
      } else {
        comboEl.style.display = "none";
      }
    }

    const buffEl = document.getElementById("buffPill");
    if (buffEl) {
      const buffs = [];
      if (hasShield) buffs.push("🛡️ โล่ดอกบัว");
      const boostLeft = Math.ceil((boostUntil - Date.now()) / 1000);
      if (boostLeft > 0) buffs.push(`⚡ พายทอง ${boostLeft}วิ`);
      if (buffs.length) {
        buffEl.style.display = "inline-flex";
        buffEl.textContent = buffs.join(" • ");
      } else {
        buffEl.style.display = "none";
      }
    }
    updateTimerDisplay();

    let idx = stages.findIndex((s) => !s.done);
    if (idx < 0) idx = stages.length - 1;

    const row = document.getElementById("mapRow");
    const first = row.querySelector(".mapitem");
    const itemW = first ? first.getBoundingClientRect().width : 82;
    const trackWidth = Math.max(0, row.scrollWidth - itemW);
    const doneCount = stages.filter((s) => s.done).length;
    const progressPct = Math.min(1, doneCount / Math.max(1, stages.length - 1));
    document.getElementById("trackDone").style.width = trackWidth * progressPct + "px";

    const currentDot = document.getElementById("dot" + idx);
    if (currentDot && started) {
      currentDot.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }

    stages.forEach((s, i) => {
      const d = document.getElementById("dot" + i);
      if (d) {
        d.classList.toggle("done", !!s.done);
        d.classList.toggle("current", i === idx && !s.done);
      }
    });
  }

  function openStage(stage) {
    if (locked || stage.done || gameEnded) return;
    locked = true;
    currentStage = stage;
    const stageIdx = stages.indexOf(stage);
    // ในโหมดสอบจริง สุ่มข้อคำถามจากชุด 26 ด่านเพื่อไม่ให้ลำดับตรงกันทุกเครื่อง
    const qStage = isExamMode() && stageIdx >= 0 ? stages[examQuestionIdxMap[stageIdx]] || stage : stage;
    currentQuestionStage = qStage;
    window.GameAudio.playFx("open");

    document.getElementById("dlgTitle").textContent = isExamMode()
      ? `ข้อสอบด่านที่ ${stage.id}: ${qStage.name}`
      : `ด่านที่ ${stage.id}: ${stage.name}`;
    document.getElementById("dlgVerse").textContent = qStage.verse;
    document.getElementById("dlgQuestion").textContent = `คำถาม: ${qStage.q}`;

    const choicesEl = document.getElementById("choices");
    choicesEl.innerHTML = "";
    selectedChoice = -1;

    // จัดเรียงตัวเลือก ก-ง โดยวางคำตอบที่ถูกไว้ตามช่องที่กระจายเท่าๆ กัน (ก=7, ข=7, ค=6, ง=6) และสุ่มตัวลวง 3 ข้อ
    const targetSlot = stageIdx >= 0 ? stageTargetAnsSlot[stageIdx] : Math.floor(Math.random() * 4);
    const correctItem = { text: qStage.choices[qStage.ans], isCorrect: true };
    const distractors = qStage.choices
      .map((text, origIdx) => ({ text, isCorrect: origIdx === qStage.ans }))
      .filter((item) => !item.isCorrect);
    for (let i = distractors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
    }
    const indexed = [];
    let dPtr = 0;
    for (let pos = 0; pos < 4; pos++) {
      if (pos === targetSlot) indexed.push(correctItem);
      else indexed.push(distractors[dPtr++]);
    }
    currentShuffledChoices = indexed;
    currentCorrectIdx = targetSlot;

    const labels = ["ก. ", "ข. ", "ค. ", "ง. "];
    indexed.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = labels[idx] + item.text;
      btn.onclick = () => submitAnswer(idx, btn);
      choicesEl.appendChild(btn);
    });

    updateChoiceHighlight();
    const fb = document.getElementById("answerFeedback");
    fb.style.display = "none";
    fb.className = "answerFeedback";
    fb.innerHTML = "";

    document.getElementById("nextBtn").style.display = "none";
    document.getElementById("dialog").style.display = "block";
  }

  function updateChoiceHighlight() {
    const btns = document.querySelectorAll(".choice");
    btns.forEach((b, i) => b.classList.toggle("selected", i === selectedChoice));
  }

  function buildVocabHtml(stageId) {
    const know = window.STAGE_KNOWLEDGE && window.STAGE_KNOWLEDGE[stageId];
    if (!know) return "";
    const chips = (know.vocab || [])
      .map((v) => `<span class="vocabChip"><b>${v.word}</b> = ${v.meaning}</span>`)
      .join("");
    return `
      <div class="vocabBox">
        <div class="vocabBoxTitle">📖 คลังคำศัพท์และวรรณศิลป์ประจำด่าน</div>
        ${chips ? `<div class="vocabTags">${chips}</div>` : ""}
        ${know.artistry ? `<div class="artistryLine">✨ <b>จุดสังเกตวรรณศิลป์:</b> ${know.artistry}</div>` : ""}
      </div>
    `;
  }

  function submitAnswer(idx, btn) {
    const allBtns = [...document.querySelectorAll(".choice")];
    allBtns.forEach((b) => (b.disabled = true));

    const exam = isExamMode();
    const qStage = currentQuestionStage || currentStage;
    const correctLabel = ["ก", "ข", "ค", "ง"][currentCorrectIdx];
    const correctText = currentShuffledChoices[currentCorrectIdx] ? currentShuffledChoices[currentCorrectIdx].text : "";
    const fb = document.getElementById("answerFeedback");

    if (idx === currentCorrectIdx) {
      if (!exam) btn.classList.add("correct");
      else btn.classList.add("selected");
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      const ci = CFG.BOAT_ENABLE_COMBO !== false && !exam ? getComboInfo(combo) : { bonus: 0, title: "" };
      const gained = CFG.SCORE_PER_STAGE + ci.bonus;
      score += gained;
      currentStage.correct = true;
      currentStage.answeredQId = qStage.id;
      window.GameAudio.playFx("ok");

      if (exam) {
        toast("บันทึกคำตอบเรียบร้อยแล้ว");
        fb.className = "answerFeedback ok";
        fb.innerHTML = `📝 บันทึกคำตอบเรียบร้อยแล้ว (โหมดสอบจริงจะสรุปผลคะแนนเมื่อจบเกม)`;
      } else {
        const comboNote = ci.bonus > 0 ? ` <br>🔥 <b>คอมโบ x${combo} (${ci.title})</b> โบนัส +${ci.bonus} คะแนน + เร่งความเร็วเรือ!` : "";
        toast(ci.bonus > 0 ? `🔥 คอมโบ x${combo}! +${gained} คะแนน` : `ตอบถูก! +${gained} คะแนน`);
        fb.className = "answerFeedback ok";
        fb.innerHTML = `✅ ถูกต้อง! คำตอบคือ <b>${correctLabel}. ${correctText}</b>${comboNote}${buildVocabHtml(qStage.id)}`;
      }
    } else {
      combo = 0;
      currentStage.answeredQId = qStage.id;
      if (exam) {
        btn.classList.add("selected");
        window.GameAudio.playFx("open");
        toast("บันทึกคำตอบเรียบร้อยแล้ว");
        fb.className = "answerFeedback ok";
        fb.innerHTML = `📝 บันทึกคำตอบเรียบร้อยแล้ว (โหมดสอบจริงจะสรุปผลคะแนนเมื่อจบเกม)`;
      } else {
        btn.classList.add("wrong");
        if (allBtns[currentCorrectIdx]) allBtns[currentCorrectIdx].classList.add("correct");
        life = CFG.ALLOW_GAME_OVER_ON_WRONG_ANSWER ? Math.max(0, life - 1) : Math.max(1, life - 1);
        window.GameAudio.playFx("bad");
        toast("ยังไม่ถูกนะ เสียชีวิต 1 ดวง");
        fb.className = "answerFeedback bad";
        fb.innerHTML = `❌ ยังไม่ถูกนะ<br>เฉลยที่ถูกต้องคือ <b>${correctLabel}. ${correctText}</b>${buildVocabHtml(qStage.id)}`;
      }
    }

    fb.style.display = "block";
    currentStage.done = true;
    updateHud();
    saveProgress();
    const nextBtn = document.getElementById("nextBtn");
    nextBtn.style.display = "block";
    nextBtn.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ===== ด่านบอส / มินิเกมคั่นกลาง =====
  function openBossMinigame(boss) {
    if (!boss || bossesDone[boss.id] || isExamMode() || CFG.BOAT_ENABLE_BOSS === false) return;
    locked = true;
    let qIdx = 0;
    let bossCorrect = 0;
    let bossBonus = 0;

    const modal = document.getElementById("bossModal");
    const titleEl = document.getElementById("bossTitle");
    const subEl = document.getElementById("bossSub");
    const progEl = document.getElementById("bossProgress");
    const promptEl = document.getElementById("bossPrompt");
    const choicesEl = document.getElementById("bossChoices");
    const fbEl = document.getElementById("bossFeedback");
    const nextBtn = document.getElementById("bossNextBtn");

    titleEl.textContent = boss.title;
    subEl.textContent = boss.subtitle;
    modal.style.display = "flex";
    window.GameAudio.playFx("open");

    function renderBossQ() {
      const item = boss.items[qIdx];
      progEl.textContent = `ข้อที่ ${qIdx + 1} / ${boss.items.length} • โบนัสสะสม +${bossBonus} คะแนน`;
      promptEl.textContent = item.line;
      fbEl.style.display = "none";
      nextBtn.style.display = "none";
      choicesEl.innerHTML = "";
      item.choices.forEach((txt, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "choice";
        b.textContent = `${["ก. ", "ข. ", "ค. "][i] || ""}${txt}`;
        b.onclick = () => {
          choicesEl.querySelectorAll("button").forEach((x) => (x.disabled = true));
          if (i === item.ans) {
            b.classList.add("correct");
            bossCorrect++;
            bossBonus += boss.bonusPerQ || 15;
            score += boss.bonusPerQ || 15;
            window.GameAudio.playFx("ok");
            fbEl.className = "answerFeedback ok";
            fbEl.innerHTML = `✅ ยอดเยี่ยม! รับโบนัสด่านบอส <b>+${boss.bonusPerQ || 15} คะแนน</b>`;
          } else {
            b.classList.add("wrong");
            const btns = choicesEl.querySelectorAll("button");
            if (btns[item.ans]) btns[item.ans].classList.add("correct");
            window.GameAudio.playFx("bad");
            fbEl.className = "answerFeedback bad";
            fbEl.innerHTML = `❌ เฉลยคือ <b>${item.choices[item.ans]}</b>`;
          }
          fbEl.style.display = "block";
          updateHud();
          nextBtn.textContent = qIdx + 1 < boss.items.length ? "ข้อถัดไป ➜" : "🏆 จบด่านบอส เดินทางต่อ ➜";
          nextBtn.style.display = "block";
        };
        choicesEl.appendChild(b);
      });
    }

    nextBtn.onclick = () => {
      qIdx++;
      if (qIdx < boss.items.length) {
        renderBossQ();
      } else {
        bossesDone[boss.id] = true;
        bossesCleared++;
        modal.style.display = "none";
        locked = false;
        saveProgress();
        toast(`⚔️ จบด่านบอส! ตอบถูก ${bossCorrect}/${boss.items.length} ข้อ (+${bossBonus} คะแนน)`);
      }
    };

    renderBossQ();
  }

  document.getElementById("nextBtn").onclick = () => {
    if (window.GameSpeech) window.GameSpeech.stop();
    const justFinishedStage = currentStage;
    document.getElementById("dialog").style.display = "none";
    locked = false;
    currentStage = null;
    if (life <= 0) {
      endGame("life_depleted");
      return;
    }
    if (stages.every((s) => s.done)) {
      endGame("completed");
      return;
    }
    // ตรวจสอบด่านบอส / มินิเกมคั่นกลาง (หลังด่าน 13 และด่าน 25)
    if (justFinishedStage && window.BOSS_MINIGAMES && !isExamMode() && CFG.BOAT_ENABLE_BOSS !== false) {
      const boss = window.BOSS_MINIGAMES.find((b) => b.afterStageId === justFinishedStage.id && !bossesDone[b.id]);
      if (boss) {
        openBossMinigame(boss);
        return;
      }
    }
    // ถ้าเพิ่งจบด่านสุดท้าย (ด่าน 26 เจดีย์ภูเขาทอง) แต่ยังมีด่านก่อนหน้าที่ข้ามไป -> แจ้งตัวเลือกพาย้อนกลับหรือสรุปผลเลย
    const lastStage = stages[stages.length - 1];
    if (justFinishedStage && justFinishedStage.id === lastStage.id) {
      const missed = stages.filter((s) => !s.done);
      if (missed.length > 0) {
        locked = true;
        const firstMissed = missed[0];
        document.getElementById("missedStageText").innerHTML =
          `คุณเดินทางถึง <b>${lastStage.name}</b> แล้ว แต่ยังมีอีก <b>${missed.length} ด่าน</b> ที่ยังไม่ได้ตอบคำถาม (เช่น <b>ด่านที่ ${firstMissed.id}: ${firstMissed.name}</b>)<br>ต้องการให้พาเรือย้อนกลับไปตอบให้ครบ หรือสรุปผลรับเกียรติบัตรเลย?`;
        document.getElementById("missedStageModal").style.display = "flex";
        document.getElementById("jumpMissedBtn").onclick = () => {
          document.getElementById("missedStageModal").style.display = "none";
          player.x = Math.max(80, firstMissed.x - 40);
          locked = false;
          toast(`พาเรือไปที่ด่านที่ ${firstMissed.id}: ${firstMissed.name}`);
        };
        document.getElementById("finishNowBtn").onclick = () => {
          document.getElementById("missedStageModal").style.display = "none";
          locked = false;
          endGame("completed_partial");
        };
      }
    }
  };

  document.getElementById("exchangeBtn").onclick = () => {
    if (lotus >= CFG.LOTUS_FOR_EXTRA_LIFE && life < CFG.MAX_LIFE) {
      lotus -= CFG.LOTUS_FOR_EXTRA_LIFE;
      life++;
      window.GameAudio.playFx("life");
      toast(`แลกดอกบัว ${CFG.LOTUS_FOR_EXTRA_LIFE} ดอก ได้ชีวิตเพิ่ม +1`);
      updateHud();
    }
  };

  function updateSheetStatusUi(state, message) {
    const el = document.getElementById("sheetStatus");
    const retryBtn = document.getElementById("retrySheetBtn");
    el.textContent = message;
    el.className = `sheetStatus ${state}`;
    retryBtn.style.display = state === "error" ? "inline-block" : "none";
  }

  function endGame(reason) {
    if (gameEnded) return;
    gameEnded = true;
    started = false;
    if (timerHandle) clearInterval(timerHandle);
    clearSavedProgress();
    if (window.GameSpeech) window.GameSpeech.stop();
    window.GameAudio.stopBgm();
    if (reason === "completed") window.GameAudio.playFx("win");

    const maxScore = stages.length * CFG.SCORE_PER_STAGE;
    const pct = Math.min(100, Math.round((score / maxScore) * 100));
    const assessment = window.GameCertificate.getAssessment(score, maxScore);
    const stagesCleared = stages.filter((s) => s.done).length;
    const correctCount = stages.filter((s) => s.correct).length;
    const wrongStages = stages
      .filter((s) => s.done && !s.correct)
      .map((s) => s.answeredQId || s.id);
    const timeText = formatTimeMMSS(elapsedSec);

    const achStats = {
      correctCount,
      totalStages: stages.length,
      stagesCleared,
      maxCombo,
      totalLotusCollected,
      goldChestsOpened,
      bossesCleared,
      elapsedSec,
    };
    const earnedBadges = (window.BOAT_ACHIEVEMENTS || [])
      .filter((a) => a.check(achStats))
      .map((a) => ({ id: a.id, icon: a.icon, name: a.name, desc: a.desc }));

    finalResult = {
      timestamp: new Date().toISOString(),
      name: studentInfo.name,
      room: studentInfo.room,
      no: studentInfo.no,
      score,
      maxScore,
      pct,
      assessment,
      stagesCleared,
      totalStages: stages.length,
      correctCount,
      totalLotusCollected,
      livesRemaining: life,
      elapsedSec,
      timeText,
      maxCombo,
      wrongStages: wrongStages.join(","),
      badges: earnedBadges.map((b) => `${b.icon} ${b.name}`),
      reason,
    };

    window.GameCertificate.renderHtml(document.getElementById("certificateBox"), finalResult);
    const badgesBox = document.getElementById("earnedBadgesBox");
    if (badgesBox) {
      if (earnedBadges.length) {
        badgesBox.style.display = "block";
        badgesBox.innerHTML = `
          <div class="earnedBadgesTitle">🏅 เหรียญตราภารกิจที่ได้รับ (${earnedBadges.length} เหรียญ) • ⏱️ เวลา ${timeText} • 🔥 คอมโบสูงสุด x${maxCombo}</div>
          <div class="earnedBadgesGrid">
            ${earnedBadges.map((b) => `<span class="badgeChip" title="${b.desc}">${b.icon} ${b.name}</span>`).join("")}
          </div>
        `;
      } else {
        badgesBox.style.display = "block";
        badgesBox.innerHTML = `<div class="earnedBadgesTitle">⏱️ เวลาที่ใช้: <b>${timeText}</b> • 🔥 คอมโบสูงสุด: <b>x${maxCombo}</b></div>`;
      }
    }
    const finaleBanner = document.getElementById("finaleBanner");
    if (finaleBanner) {
      finaleBanner.style.display = reason === "completed" ? "block" : "none";
    }
    document.getElementById("end").style.display = "flex";

    // บันทึกคะแนนอัตโนมัติลง Google Sheets
    window.GameSheets.submitResult(finalResult, updateSheetStatusUi);
  }

  function update() {
    if (started && !locked && !gameEnded) {
      const ci = CFG.BOAT_ENABLE_COMBO !== false ? getComboInfo(combo) : { speedMult: 1 };
      const boostMult = Date.now() < boostUntil ? 1.45 : 1;
      const sp = CFG.PLAYER_SPEED * ci.speedMult * boostMult;
      if (keys.left || keys.arrowleft || keys.a) {
        player.x -= sp;
        player.dir = -1;
      }
      if (keys.right || keys.arrowright || keys.d) {
        player.x += sp;
        player.dir = 1;
      }
      if ((keys.jump || keys.arrowup || keys.w || keys[" "]) && player.onWater) {
        player.vy = CFG.JUMP_VELOCITY;
        player.onWater = false;
        window.GameAudio.playFx("jump");
      }

      player.vy += CFG.GRAVITY;
      player.y += player.vy;
      if (player.y > 0) {
        player.y = 0;
        player.vy = 0;
        player.onWater = true;
      }

      player.x = Math.max(80, Math.min(worldW - 220, player.x));
      if (player.hitCool > 0) player.hitCool--;

      cam = Math.max(0, Math.min(worldW - W, player.x - W * vp.camLead));

      // เก็บดอกบัว
      const pickRadius = vp.input === "touch" ? 74 : 68;
      for (const it of lotusItems) {
        if (!it.got && Math.abs(player.x - it.x) < pickRadius && Math.abs(player.y - it.y) < pickRadius) {
          it.got = true;
          lotus++;
          totalLotusCollected++;
          window.GameAudio.playFx("lotus");
          toast("เก็บดอกบัว +1 ดอก");
          if (totalLotusCollected >= 15) unlockHongSkin();
          updateHud();
          saveProgress();
        }
      }

      // เก็บไอเทมพิเศษ (พายทอง / โล่ดอกบัว)
      for (const pw of powerItems) {
        if (!pw.got && Math.abs(player.x - pw.x) < pickRadius && Math.abs(player.y - pw.y) < pickRadius) {
          pw.got = true;
          if (pw.kind === "paddle") {
            boostUntil = Date.now() + 6000;
            window.GameAudio.playFx("win");
            toast("⚡ เก็บพายทอง! เร่งความเร็วเรือ 6 วินาที!");
          } else {
            hasShield = true;
            window.GameAudio.playFx("life");
            toast("🛡️ เก็บโล่ดอกบัว! ป้องกันอุปสรรคได้ 1 ครั้ง");
          }
          updateHud();
          saveProgress();
        }
      }

      // เก็บหีบการ์ดทอง / การ์ดดำ
      for (const ch of cardChests) {
        if (!ch.opened && Math.abs(player.x - ch.x) < 62 && Math.abs(player.y - ch.y) < 62) {
          ch.opened = true;
          openFateCard(ch.kind);
          break;
        }
      }

      // เช็คชนอุปสรรค (ปรับ hitbox ตามอุปกรณ์เพื่อความยุติธรรมบนจอสัมผัส)
      const mobileMode = vp.input === "touch" || vp.device !== "desktop";
      const hitW = mobileMode ? 24 : 34;
      const hitY = mobileMode ? -18 : -38;
      for (const ob of obstacles) {
        if (player.hitCool <= 0 && Math.abs(player.x - ob.x) < hitW && player.y > hitY) {
          if (hasShield) {
            hasShield = false;
            player.hitCool = 55;
            window.GameAudio.playFx("ok");
            toast("🛡️ โล่ดอกบัวช่วยกันอุปสรรคไว้ได้! ไม่เสียหัวใจ");
            updateHud();
          } else {
            life = Math.max(0, life - 1);
            player.hitCool = 55;
            player.x = Math.max(80, player.x - 80);
            window.GameAudio.playFx("boom");
            const obLabel = ob.type === "croc" ? "จระเข้" : ob.type === "wave" ? "คลื่นเรือสำเภา" : "อุปสรรค";
            toast(`ชน${obLabel}! เสียชีวิต 1 ดวง`);
            updateHud();
            if (life <= 0) {
              endGame("life_depleted");
              break;
            }
          }
        }
      }

      // เมื่อล่องเรือถึงสถานที่ที่ยังไม่ได้ตอบ -> เปิดคำถามอัตโนมัติทันที
      const near = stages.find((s) => !s.done && Math.abs(player.x - s.x) < 72);
      if (near) {
        keys.left = false;
        keys.right = false;
        keys.arrowleft = false;
        keys.arrowright = false;
        keys.a = false;
        keys.d = false;
        keys.enter = false;
        keys.act = false;
        openStage(near);
      }
    }

    draw();
    requestAnimationFrame(update);
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function draw() {
    const ry = riverY();
    const now = Date.now();
    ctx.clearRect(0, 0, W, H);

    // พื้นหลังท้องฟ้าและแม่น้ำเปลี่ยนช่วงเวลาตามเส้นทางนิราศภูเขาทอง (เช้า -> กลางวัน -> เย็น -> รุ่งเช้าวันอุโบสถ)
    const prog = Math.max(0, Math.min(1, player.x / Math.max(1, worldW - 220)));
    let skyTop = "#6eb5ff";
    let skyMid = "#ffd28c";
    let waterTop = "#2b94bd";
    let waterBot = "#075d85";
    let sunColor = "rgba(255, 224, 112, 0.85)";
    let sunYRatio = 0.42;

    if (prog < 0.3) {
      // ช่วงเช้า (วัดราชบูรณะ - บางโพธิ์)
      skyTop = "#6eb5ff";
      skyMid = "#ffe0a3";
      waterTop = "#2e9cc4";
      waterBot = "#09638c";
      sunYRatio = 0.44;
    } else if (prog < 0.62) {
      // ช่วงกลางวัน (บ้านญวน - สามโคก)
      skyTop = "#3aa0f2";
      skyMid = "#b7e6ff";
      waterTop = "#1f8eb8";
      waterBot = "#06557a";
      sunColor = "rgba(255, 245, 168, 0.9)";
      sunYRatio = 0.24;
    } else if (prog < 0.88) {
      // ช่วงยามเย็นพระอาทิตย์ตก (บ้านงิ้ว - เกาะใหญ่ราชคราม - กรุงเก่า - วัดพระเมรุ)
      skyTop = "#4f3b78";
      skyMid = "#f2845c";
      waterTop = "#7a4d6e";
      waterBot = "#1a2b4c";
      sunColor = "rgba(255, 128, 64, 0.9)";
      sunYRatio = 0.48;
    } else {
      // รุ่งเช้าวันอุโบสถ (เจดีย์ภูเขาทอง)
      skyTop = "#7d88d9";
      skyMid = "#ffc4c4";
      waterTop = "#3f8eb5";
      waterBot = "#0e4d73";
      sunColor = "rgba(255, 222, 130, 0.92)";
      sunYRatio = 0.4;
    }

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(0.47, skyMid);
    sky.addColorStop(0.52, waterTop);
    sky.addColorStop(1, waterBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // ดวงอาทิตย์
    ctx.fillStyle = sunColor;
    ctx.beginPath();
    ctx.arc(460 - cam * 0.04, H * sunYRatio, 58, 0, Math.PI * 2);
    ctx.fill();

    // เมฆ
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    for (let i = 0; i < 4; i++) {
      const x = (((i * 520 - cam * 0.12) % (W + 280)) + (W + 280)) % (W + 280) - 120;
      ctx.beginPath();
      ctx.ellipse(x + 80, 95 + i * 26, 56, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 124, 82 + i * 26, 46, 28, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 166, 98 + i * 26, 50, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // แนวต้นไม้ฝั่งไกล
    ctx.fillStyle = "#245435";
    for (let i = 0; i < 24; i++) {
      const x = i * 360 - cam * 0.45;
      if (x < -260 || x > W + 260) continue;
      ctx.beginPath();
      ctx.arc(x, ry - 102, 82, 0, Math.PI * 2);
      ctx.arc(x + 78, ry - 118, 106, 0, Math.PI * 2);
      ctx.arc(x + 158, ry - 94, 78, 0, Math.PI * 2);
      ctx.fill();
    }

    // ตลิ่ง
    ctx.fillStyle = "#6d4429";
    ctx.fillRect(0, ry - 68, W, 26);

    // คลื่นน้ำ
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    const waveOffset = ((-cam % 140) + 140) % 140;
    for (let x = waveOffset - 140; x < W + 140; x += 140) {
      ctx.beginPath();
      ctx.arc(x, ry + 118, 36, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 70, ry + 146, 28, Math.PI, 0);
      ctx.stroke();
    }

    // สถานที่สำคัญ 25 ด่าน (ปรับขนาดอัตโนมัติตามสเกลอุปกรณ์)
    const sc = vp.scale;
    const iconSize = Math.round(120 * sc);
    for (const s of stages) {
      const sx = s.x - cam;
      if (sx < -180 || sx > W + 180) continue;

      const art = window.GameArt.getLandmarkDataUri(s.iconTheme);
      if (art.image && art.image.complete) {
        ctx.drawImage(art.image, sx - iconSize / 2, ry - iconSize - 44 * sc, iconSize, iconSize);
      }

      // ป้ายชื่อสถานที่ปรับขนาดอัตโนมัติ
      let labelFont = Math.round(17 * Math.max(0.82, sc));
      ctx.font = `bold ${labelFont}px "Noto Sans Thai", Tahoma, sans-serif`;
      const maxLabelW = Math.round(240 * Math.max(0.78, sc));
      while (ctx.measureText(s.name).width > maxLabelW - 20 && labelFont > 11) {
        labelFont--;
        ctx.font = `bold ${labelFont}px "Noto Sans Thai", Tahoma, sans-serif`;
      }
      const labelW = Math.min(maxLabelW, Math.max(136 * sc, ctx.measureText(s.name).width + 24));
      const labelH = Math.round(36 * Math.max(0.82, sc));
      ctx.fillStyle = "#4d2a10";
      ctx.strokeStyle = "#ffd45c";
      ctx.lineWidth = 2.5;
      drawRoundedRect(sx - labelW / 2, ry - labelH - 4, labelW, labelH, 10);

      ctx.fillStyle = "#fff4cc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.name, sx, ry - labelH / 2 - 4);

      // จุดแสดงสถานะด่าน (? หรือ ✓)
      const isNear = !s.done && Math.abs(player.x - s.x) < 96;
      const badgeR = Math.round((isNear ? 26 : 22) * Math.max(0.82, sc));
      ctx.fillStyle = s.done ? "#2e8b47" : isNear ? "#ff9f1c" : "#ffd45c";
      ctx.strokeStyle = "#5c3312";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, ry + 16 * sc, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = s.done ? "#ffffff" : "#4d2a10";
      ctx.font = `bold ${Math.round(21 * Math.max(0.82, sc))}px "Noto Sans Thai", Tahoma, sans-serif`;
      ctx.fillText(s.done ? "✓" : "?", sx, ry + 17 * sc);

      if (isNear && started && !locked) {
        const promptW = Math.round(168 * Math.max(0.86, sc));
        ctx.fillStyle = "rgba(45,25,10,0.88)";
        ctx.strokeStyle = "#ffd45c";
        ctx.lineWidth = 2;
        drawRoundedRect(sx - promptW / 2, ry + 46 * sc, promptW, 28, 14);
        ctx.fillStyle = "#fff8dc";
        ctx.font = 'bold 12.5px "Noto Sans Thai", Tahoma, sans-serif';
        ctx.fillText("กำลังเข้าสู่ด่านคำถาม...", sx, ry + 46 * sc + 14);
      }
    }

    // ดอกบัว
    const lotusSize = Math.round(56 * sc);
    for (const it of lotusItems) {
      if (it.got) continue;
      const x = it.x - cam;
      if (x < -70 || x > W + 70) continue;
      const y = ry + 84 * sc + it.y * sc + Math.sin(now / 420 + it.x) * 6;
      if (window.GameArt.lotusImg.complete) {
        ctx.drawImage(window.GameArt.lotusImg, x - lotusSize / 2, y - lotusSize / 2, lotusSize, lotusSize);
      }
    }

    // หีบการ์ดทอง (สมถวิล) และการ์ดดำ (ตกอับ)
    const chestSize = Math.round(48 * sc);
    for (const ch of cardChests) {
      if (ch.opened) continue;
      const x = ch.x - cam;
      if (x < -80 || x > W + 80) continue;
      const y = ry + 84 * sc + ch.y * sc + Math.sin(now / 360 + ch.x) * 5;
      ctx.save();
      ctx.translate(x, y);
      const isGold = ch.kind === "gold";
      ctx.fillStyle = isGold ? "#f6c12b" : "#242228";
      ctx.strokeStyle = isGold ? "#7a451b" : "#ff6b6b";
      ctx.lineWidth = 3;
      drawRoundedRect(-chestSize / 2, -chestSize / 2, chestSize, chestSize, 10);
      ctx.fillStyle = isGold ? "#fff4cc" : "#ff8787";
      ctx.font = `bold ${Math.round(18 * Math.max(0.8, sc))}px "Noto Sans Thai", Tahoma, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isGold ? "★" : "⚡", 0, -2);
      ctx.font = `bold ${Math.round(10 * Math.max(0.85, sc))}px "Noto Sans Thai", Tahoma, sans-serif`;
      ctx.fillStyle = isGold ? "#4d2a10" : "#ffd6d6";
      ctx.fillText(isGold ? "การ์ดทอง" : "การ์ดดำ", 0, chestSize / 2 + 12);
      ctx.restore();
    }

    // ไอเทมพิเศษในแม่น้ำ (พายทอง / โล่ดอกบัว)
    for (const pw of powerItems) {
      if (pw.got) continue;
      const x = pw.x - cam;
      if (x < -70 || x > W + 70) continue;
      const y = ry + 84 * sc + pw.y * sc + Math.sin(now / 340 + pw.x) * 6;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      window.GameArt.drawPowerItem(ctx, 0, 0, pw.kind, now);
      ctx.restore();
    }

    // อุปสรรค
    for (const ob of obstacles) {
      const x = ob.x - cam;
      if (x < -90 || x > W + 90) continue;
      ctx.save();
      ctx.translate(x, ry + 80 * sc);
      ctx.scale(sc, sc);
      window.GameArt.drawObstacle(ctx, 0, 0, ob.type, now);
      ctx.restore();
    }

    // เรือและสุนทรภู่
    const px = player.x - cam;
    const py = ry + 84 * sc + player.y * sc;
    const ciDraw = CFG.BOAT_ENABLE_COMBO !== false ? getComboInfo(combo) : { level: 0 };
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);
    window.GameArt.drawPlayerBoat(ctx, 0, 0, player.dir, now, player.hitCool, {
      skin: selectedSkin,
      hasShield,
      boostGlow: now < boostUntil,
      comboLevel: ciDraw.level,
    });
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = `bold ${Math.round(17 * Math.max(0.82, sc))}px "Noto Sans Thai", Tahoma, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("สุนทรภู่", px, py - 118 * sc);
  }

  // การควบคุมด้วยคีย์บอร์ด
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

    const k = e.key.toLowerCase();
    const cardModal = document.getElementById("cardModal");
    if (cardModal && cardModal.style.display === "flex" && k === "enter") {
      e.preventDefault();
      document.getElementById("closeCardBtn").click();
      return;
    }

    const dialogOpen = document.getElementById("dialog").style.display === "block";
    const nextVisible = document.getElementById("nextBtn").style.display === "block";

    if (dialogOpen && nextVisible && k === "enter") {
      e.preventDefault();
      document.getElementById("nextBtn").click();
      return;
    }

    if (dialogOpen && !nextVisible) {
      const choices = document.querySelectorAll(".choice");
      if (k === "arrowdown") {
        e.preventDefault();
        selectedChoice = selectedChoice < 0 ? 0 : (selectedChoice + 1) % choices.length;
        updateChoiceHighlight();
        return;
      }
      if (k === "arrowup") {
        e.preventDefault();
        selectedChoice = selectedChoice < 0 ? choices.length - 1 : (selectedChoice - 1 + choices.length) % choices.length;
        updateChoiceHighlight();
        return;
      }
      if (k === "enter") {
        e.preventDefault();
        if (selectedChoice >= 0 && choices[selectedChoice]) choices[selectedChoice].click();
        return;
      }
    }

    if (["arrowleft", "arrowright", "arrowup", " ", "enter"].includes(k)) {
      e.preventDefault();
    }
    keys[k] = true;
    if (k === "enter") keys.enter = true;
  });

  window.addEventListener("keyup", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    const k = e.key.toLowerCase();
    keys[k] = false;
    if (k === "enter") keys.enter = false;
  });

  // ปุ่มสัมผัสบนมือถือ
  document.querySelectorAll(".ctl").forEach((el) => {
    const k = el.dataset.k;
    const on = (e) => {
      e.preventDefault();
      if (el.setPointerCapture && e.pointerId != null) {
        try {
          el.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
      keys[k] = true;
    };
    const off = (e) => {
      e.preventDefault();
      keys[k] = false;
    };
    el.addEventListener("pointerdown", on, { passive: false });
    el.addEventListener("pointerup", off, { passive: false });
    el.addEventListener("pointercancel", off, { passive: false });
    el.addEventListener("pointerleave", off, { passive: false });
    el.addEventListener("lostpointercapture", off, { passive: false });
    if (k === "act") {
      el.addEventListener(
        "click",
        (e) => {
          e.preventDefault();
          keys.act = true;
          setTimeout(() => (keys.act = false), 160);
        },
        { passive: false },
      );
    }
  });

  // ป้องกันการซูมหรือเมนูคลิกขวาบนมือถือ/iPad เวลาแตะปุ่มควบคุมรัวๆ
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", (e) => {
    if (e.target && e.target.closest && e.target.closest(".ctl")) e.preventDefault();
  });

  // ปิดหน้าต่างการ์ดสุ่มเหตุการณ์
  const closeCardBtn = document.getElementById("closeCardBtn");
  if (closeCardBtn) {
    closeCardBtn.onclick = () => {
      if (window.GameSpeech) window.GameSpeech.stop();
      document.getElementById("cardModal").style.display = "none";
      locked = false;
      if (life <= 0) endGame("life_depleted");
    };
  }

  // ปุ่มฟังเสียงอ่านบทกลอน (Web Speech API)
  const speakVerseBtn = document.getElementById("speakVerseBtn");
  if (speakVerseBtn) {
    speakVerseBtn.onclick = () => {
      if (!currentStage || !window.GameSpeech) return;
      const ok = window.GameSpeech.speak(currentStage.verse, (st) => {
        speakVerseBtn.textContent = st === "speaking" ? "⏹️ กำลังอ่าน..." : "🔊 ฟังบทกลอน";
      });
      if (!ok) toast("เบราว์เซอร์นี้ไม่รองรับเสียงอ่านอัตโนมัติ");
    };
  }
  const speakCardBtn = document.getElementById("speakCardBtn");
  if (speakCardBtn) {
    speakCardBtn.onclick = () => {
      if (!currentCardVerse || !window.GameSpeech) return;
      const ok = window.GameSpeech.speak(currentCardVerse, (st) => {
        speakCardBtn.textContent = st === "speaking" ? "⏹️ กำลังอ่าน..." : "🔊 ฟังคำประพันธ์";
      });
      if (!ok) toast("เบราว์เซอร์นี้ไม่รองรับเสียงอ่านอัตโนมัติ");
    };
  }

  // ตรวจสอบเซฟค้างไว้ (Auto-Save)
  const saved = loadSavedProgress();
  if (saved && saved.studentInfo && saved.studentInfo.name) {
    const doneNum = (saved.stagesDone || []).filter(Boolean).length;
    const banner = document.getElementById("resumeBanner");
    document.getElementById("resumeText").innerHTML =
      `💾 พบข้อมูลที่เล่นค้างไว้: <b>${saved.studentInfo.name}</b> (${saved.studentInfo.room}) • ผ่านแล้ว ${doneNum}/${stages.length} ด่าน • คะแนน ${saved.score}`;
    banner.style.display = "block";
    document.getElementById("resumeBtn").onclick = () => {
      studentInfo = saved.studentInfo;
      player.x = saved.playerX || 150;
      score = saved.score || 0;
      lotus = saved.lotus || 0;
      totalLotusCollected = saved.totalLotusCollected || 0;
      life = Math.max(1, saved.life || CFG.INITIAL_LIFE);
      combo = saved.combo || 0;
      maxCombo = saved.maxCombo || 0;
      goldChestsOpened = saved.goldChestsOpened || 0;
      bossesCleared = saved.bossesCleared || 0;
      bossesDone = saved.bossesDone || {};
      hasShield = !!saved.hasShield;
      selectedSkin = saved.selectedSkin || "maad";
      elapsedSec = saved.elapsedSec || 0;
      if (Array.isArray(saved.stagesDone)) {
        stages.forEach((s, i) => {
          s.done = !!saved.stagesDone[i];
          s.correct = !!(saved.stagesCorrect && saved.stagesCorrect[i]);
        });
      }
      if (Array.isArray(saved.lotusGot)) {
        lotusItems.forEach((it, i) => {
          it.got = !!saved.lotusGot[i];
        });
      }
      if (Array.isArray(saved.chestsOpened)) {
        cardChests.forEach((c, i) => {
          c.opened = !!saved.chestsOpened[i];
        });
      }
      if (Array.isArray(saved.powersGot)) {
        powerItems.forEach((p, i) => {
          p.got = !!saved.powersGot[i];
        });
      }
      document.getElementById("start").style.display = "none";
      started = true;
      startTimer();
      updateHud();
      window.GameAudio.startBgm();
      toast("กู้คืนความคืบหน้าเรียบร้อย!");
      if (!loopStarted) {
        loopStarted = true;
        update();
      }
    };
    document.getElementById("clearSaveBtn").onclick = () => {
      clearSavedProgress();
      banner.style.display = "none";
      toast("ล้างข้อมูลค้างไว้แล้ว");
    };
  }

  // หน้าต่างคู่มือการเล่น
  const helpModal = document.getElementById("helpModal");
  const openHelp = () => {
    helpModal.style.display = "flex";
  };
  const closeHelp = () => {
    helpModal.style.display = "none";
  };
  document.getElementById("helpBtn").onclick = openHelp;
  document.getElementById("startHelpBtn").onclick = openHelp;
  document.getElementById("closeHelpBtn").onclick = closeHelp;
  helpModal.addEventListener("click", (e) => {
    if (e.target === helpModal) closeHelp();
  });

  // ปุ่มเสียง
  document.getElementById("musicBtn").onclick = () => {
    const on = window.GameAudio.toggleMusic(started);
    const btn = document.getElementById("musicBtn");
    btn.textContent = on ? "🎵 เพลง ON" : "🎵 เพลง OFF";
    btn.classList.toggle("off", !on);
  };

  document.getElementById("fxBtn").onclick = () => {
    const on = window.GameAudio.toggleFx();
    const btn = document.getElementById("fxBtn");
    btn.textContent = on ? "🔊 เอฟเฟกต์ ON" : "🔇 เอฟเฟกต์ OFF";
    btn.classList.toggle("off", !on);
  };

  // เริ่มเกมจากฟอร์ม
  document.getElementById("startForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("studentName").value.trim();
    let room = document.getElementById("studentRoom").value.trim();
    const no = document.getElementById("studentNo").value.trim();
    if (!name || !room || !no) {
      toast("กรุณากรอกชื่อ-นามสกุล ห้องเรียน และเลขที่ให้ครบก่อนเริ่มเกม");
      return;
    }
    if (/^\d+\/\d+$/.test(room)) room = `ม.${room}`;

    studentInfo = { name, room, no };
    const gameEl = document.getElementById("game");
    if (window.matchMedia("(pointer: coarse)").matches && gameEl.requestFullscreen) {
      gameEl.requestFullscreen().catch(() => {});
    }

    document.getElementById("start").style.display = "none";
    started = true;
    startTimer();
    updateHud();
    window.GameAudio.startBgm();
    window.GameAudio.playFx("ok");

    if (!loopStarted) {
      loopStarted = true;
      update();
    }
  });

  // ปุ่มทบทวนบทกลอนและเฉลยทั้ง 26 ด่านหลังจบเกม
  const reviewModal = document.getElementById("reviewModal");
  const reviewStagesBtn = document.getElementById("reviewStagesBtn");
  if (reviewStagesBtn && reviewModal) {
    reviewStagesBtn.onclick = () => {
      const correctNum = stages.filter((s) => s.correct).length;
      document.getElementById("reviewSummary").textContent =
        `ตอบถูก ${correctNum} จาก ${stages.length} ด่าน • กดปุ่ม 🔊 เพื่อฟังเสียงอ่านบทกลอนแต่ละสถานที่ได้`;
      const listEl = document.getElementById("reviewList");
      listEl.innerHTML = stages
        .map((s) => {
          const status = !s.done ? "⚪ ยังไม่ได้ตอบ" : s.correct ? "✅ ตอบถูก" : "❌ ตอบผิด";
          const cls = !s.done ? "" : s.correct ? "ok" : "bad";
          return `
            <div class="reviewItem ${cls}">
              <div class="reviewItemHead">
                <strong>ด่านที่ ${s.id}: ${s.name} (${status})</strong>
                <button type="button" class="speakBtn revSpeakBtn" data-sid="${s.id}">🔊 ฟังกลอน</button>
              </div>
              <div class="reviewVerse">${s.verse}</div>
              <div style="font-size:13.5px;margin-bottom:4px;"><b>คำถาม:</b> ${s.q}</div>
              <div class="reviewAns">เฉลย: ${s.choices[s.ans]}</div>
            </div>
          `;
        })
        .join("");
      listEl.querySelectorAll(".revSpeakBtn").forEach((b) => {
        b.onclick = () => {
          const st = stages.find((x) => x.id === Number(b.dataset.sid));
          if (st && window.GameSpeech) window.GameSpeech.speak(st.verse);
        };
      });
      reviewModal.style.display = "flex";
    };
    document.getElementById("closeReviewBtn").onclick = () => {
      if (window.GameSpeech) window.GameSpeech.stop();
      reviewModal.style.display = "none";
    };
    reviewModal.addEventListener("click", (e) => {
      if (e.target === reviewModal) {
        if (window.GameSpeech) window.GameSpeech.stop();
        reviewModal.style.display = "none";
      }
    });
  }

  // ปุ่มหน้าจบเกม
  document.getElementById("downloadCertBtn").onclick = () => {
    if (finalResult) window.GameCertificate.downloadJPG(finalResult);
  };
  document.getElementById("printCertBtn").onclick = () => window.print();
  document.getElementById("replayBtn").onclick = () => window.location.reload();
  document.getElementById("retrySheetBtn").onclick = () => {
    window.GameSheets.retryLast(updateSheetStatusUi);
  };

  // หน้าต่างสมุดภาพบันทึกการเดินทาง (Travel Journal / Passport 26 สถานที่)
  const journalModal = document.getElementById("journalModal");
  const journalBtn = document.getElementById("journalBtn");
  if (journalBtn && journalModal) {
    const closeJournal = () => {
      if (window.GameSpeech) window.GameSpeech.stop();
      journalModal.style.display = "none";
    };
    const renderJournal = () => {
      const goldCount = stages.filter((s) => s.correct).length;
      const doneCount = stages.filter((s) => s.done).length;
      document.getElementById("journalSub").textContent =
        `สะสมตราประทับทอง ${goldCount}/${stages.length} สถานที่ • เดินทางผ่านแล้ว ${doneCount} ด่าน (แตะสถานที่ที่ปลดล็อกเพื่ออ่านกลอนและคำศัพท์)`;
      const detailEl = document.getElementById("journalDetail");
      detailEl.style.display = "none";
      const grid = document.getElementById("journalGrid");
      grid.innerHTML = stages
        .map((s) => {
          const know = (window.STAGE_KNOWLEDGE && window.STAGE_KNOWLEDGE[s.id]) || {};
          const imgSrc = know.boardImg || window.GameArt.getLandmarkDataUri(s.iconTheme).uri;
          const cls = !s.done ? "locked" : s.correct ? "gold" : "done";
          const mark = !s.done ? "🔒 ยังไม่ถึง" : s.correct ? "💮 ตราประทับทอง" : "✓ ผ่านแล้ว";
          return `
            <button type="button" class="passportStamp ${cls}" data-sid="${s.id}">
              <span class="stampNum">ด่านที่ ${s.id}</span>
              <img src="${imgSrc}" alt="${s.name}" loading="lazy" />
              <span class="stampName">${s.name}</span>
              <span class="stampMark ${cls}">${mark}</span>
            </button>
          `;
        })
        .join("");

      grid.querySelectorAll(".passportStamp").forEach((card) => {
        card.onclick = () => {
          const st = stages.find((x) => x.id === Number(card.dataset.sid));
          if (!st || !st.done) {
            toast("ล่องเรือไปตอบคำถามด่านนี้ก่อน เพื่อปลดล็อกหน้าบันทึก!");
            return;
          }
          detailEl.style.display = "block";
          detailEl.innerHTML = `
            <div class="journalDetailTop">
              <strong>📍 ด่านที่ ${st.id}: ${st.name} ${st.correct ? "💮" : ""}</strong>
              <button type="button" class="speakBtn" id="journalSpeakBtn">🔊 ฟังบทกลอน</button>
            </div>
            <div class="reviewVerse" style="margin:6px 0;">${st.verse}</div>
            ${buildVocabHtml(st.id)}
          `;
          document.getElementById("journalSpeakBtn").onclick = () => {
            if (window.GameSpeech) window.GameSpeech.speak(st.verse);
          };
          detailEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        };
      });
    };

    journalBtn.onclick = () => {
      renderJournal();
      journalModal.style.display = "flex";
    };
    document.getElementById("closeJournalBtn").onclick = closeJournal;
    journalModal.addEventListener("click", (e) => {
      if (e.target === journalModal) closeJournal();
    });
  }

  // โหลดค่าหลังบ้านล่าสุดแล้วรีเฟรช UI โหมดสอบจริง (ถ้าครูเปิดไว้)
  if (window.loadRemoteGameConfig) {
    window.loadRemoteGameConfig().then(() => {
      life = CFG.INITIAL_LIFE;
      refreshExamUi();
      updateHud();
    });
  }

  initStaticUi();
  buildMap();
  updateHud();
  draw();
})();
