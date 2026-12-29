// เอ็นจินโหมดบอร์ดเกมเศรษฐีนิราศภูเขาทอง (ใช้ข้อมูลโฉนด 24 แห่ง + การ์ดทอง 25 ใบ + การ์ดดำ 25 ใบ)
(() => {
  const { DEED_BY_ID, BOARD_TILES, GOLD_CARDS, BLACK_CARDS } = window.BOARD_DATA;
  const PLAYER_COLORS = ["#d94e2a", "#2980b9", "#27ae60", "#8e44ad", "#d4ac0d"];
  const getCfg = () => window.GAME_CONFIG || {};
  const getStartMoney = () => Number(getCfg().BOARD_START_MONEY) || 10000;
  const getPassStartBonus = () => Number(getCfg().BOARD_PASS_START ?? 1000);
  const getOddEvenUses = () => Number(getCfg().BOARD_ODD_EVEN_USES ?? 3);
  const getQuizMode = () => String(getCfg().BOARD_QUIZ_MODE || "hybrid");
  const getQuizBonus = () => Number(getCfg().BOARD_QUIZ_BONUS ?? 500);
  const getBuyDiscountPct = () => Math.max(0, Math.min(80, Number(getCfg().BOARD_QUIZ_BUY_DISCOUNT ?? 30)));
  const getRentDiscountPct = () => Math.max(0, Math.min(100, Number(getCfg().BOARD_QUIZ_RENT_DISCOUNT ?? 50)));

  let players = [];
  let ownership = {}; // deedId -> { ownerIdx, houses: 0..4 }
  let turnIdx = 0;
  let hasRolled = false;
  let busy = false;
  let gameEnded = false;
  let roomName = "ม.1/1";
  let timerSeconds = 0;
  let timerInterval = null;
  let onlineRole = "local"; // "local" | "host" | "guest"
  let myOnlineIdx = -1;
  let pendingAction = null;
  let lastPendingKey = "";
  let logsHistory = [];
  let winnerSummary = null;
  let diceMode = "normal"; // "normal" | "even" | "odd"
  const BOARD_SAVE_KEY = "nirat_board_save_v1";

  const CHAR_EMOJI = {
    sunthorn: "🙏",
    explorer: "🧳",
    cat: "🐱",
    elephant: "🐘",
    frog: "🐸",
    rabbit: "🐰",
  };

  function getAnyTileImg(tile) {
    if (tile.type === "deed") return getDeedTileImg(tile.deedId);
    return getSpecialTileImg(tile);
  }

  function setQuickActions(buttons) {
    const bar = document.getElementById("quickActionBar");
    if (!bar) return;
    bar.innerHTML = "";
    if (!Array.isArray(buttons) || !buttons.length) return;
    buttons.forEach((cfg) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `bBtn bBtnSm ${cfg.cls || "bBtnPrimary"}`;
      b.textContent = cfg.label;
      b.disabled = !!cfg.disabled;
      b.onclick = () => {
        document.getElementById("actionModal").style.display = "none";
        bar.innerHTML = "";
        if (cfg.onClick) cfg.onClick();
      };
      bar.appendChild(b);
    });
  }

  function updateDiceModeUi() {
    const cur = players[turnIdx];
    const left = cur && typeof cur.oddEvenLeft === "number" ? cur.oddEvenLeft : 3;
    if (left <= 0 && diceMode !== "normal") diceMode = "normal";
    document.querySelectorAll(".oeCount").forEach((el) => {
      el.textContent = left;
    });
    document.querySelectorAll(".dmBtn").forEach((btn) => {
      const m = btn.dataset.dmode;
      btn.classList.toggle("active", m === diceMode);
      btn.disabled = (m === "even" || m === "odd") && (left <= 0 || !isMyTurnControl() || hasRolled || busy);
    });
  }

  function syncOnlineState() {
    if (onlineRole !== "host" || !window.BoardOnline) return;
    window.BoardOnline.broadcast({
      type: "STATE_SYNC",
      state: {
        players,
        ownership,
        turnIdx,
        hasRolled,
        busy,
        gameEnded,
        diceText: document.getElementById("diceBox").textContent,
        logs: logsHistory.slice(0, 25),
        pendingAction,
        roomName,
        timerSeconds,
        winnerSummary,
      },
    });
  }

  function isMyTurnControl() {
    const cur = players[turnIdx];
    if (!cur || cur.bankrupt || cur.isBot || gameEnded) return false;
    if (onlineRole === "local") return true;
    return turnIdx === myOnlineIdx;
  }

  function saveBoardState() {
    if (!players.length || gameEnded) return;
    try {
      localStorage.setItem(
        BOARD_SAVE_KEY,
        JSON.stringify({ players, ownership, turnIdx, hasRolled, roomName, timerSeconds, savedAt: Date.now() }),
      );
    } catch (_) {}
  }

  function clearBoardSave() {
    try {
      localStorage.removeItem(BOARD_SAVE_KEY);
    } catch (_) {}
  }

  function loadBoardSave() {
    try {
      const raw = localStorage.getItem(BOARD_SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function findStageQuestion(deedName) {
    const stages = window.GAME_STAGES || [];
    if (!stages.length) return null;
    const key = String(deedName || "").replace(/\s+/g, "");
    const exact = stages.find((s) => s.name.replace(/\s+/g, "").includes(key) || key.includes(s.name.replace(/\s+/g, "")));
    return exact || stages[Math.floor(Math.random() * stages.length)];
  }

  function openLiteratureQuizModal(stage, titleText, rewardLabel, onResult) {
    const indexed = stage.choices.map((text, idx) => ({ text, isCorrect: idx === stage.ans }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    const labels = ["ก. ", "ข. ", "ค. ", "ง. "];
    const card = document.getElementById("actionModalCard");
    card.className = "bModal";
    document.getElementById("actionTag").textContent = `📚 คำถามวรรณคดี (${rewardLabel})`;
    document.getElementById("actionTitle").textContent = titleText;
    const body = document.getElementById("actionBody");
    body.innerHTML = `
      <div class="quizVerseBox">${stage.verse.replace(/\n/g, "<br>")}</div>
      <div style="text-align:center;"><button type="button" id="bQuizSpeakBtn" class="bSpeakBtn">🔊 ฟังเสียงอ่านบทกลอน</button></div>
      <div class="quizQuestionBox">คำถาม: ${stage.q}</div>
      <div class="quizChoiceList" id="bQuizChoices"></div>
    `;
    document.getElementById("actionButtons").innerHTML = "";
    const speakBtn = document.getElementById("bQuizSpeakBtn");
    if (speakBtn) {
      speakBtn.onclick = () => {
        if (window.GameSpeech) window.GameSpeech.speak(stage.verse);
      };
    }
    const list = document.getElementById("bQuizChoices");
    indexed.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quizChoiceBtn";
      btn.textContent = labels[idx] + item.text;
      btn.onclick = () => {
        if (window.GameSpeech) window.GameSpeech.stop();
        document.getElementById("actionModal").style.display = "none";
        onResult(item.isCorrect, indexed.find((x) => x.isCorrect).text);
      };
      list.appendChild(btn);
    });
    document.getElementById("actionModal").style.display = "flex";
  }

  // คำนวณตำแหน่ง (row, col) บนตาราง 9x9 ทวนเข็มนาฬิกาเริ่มจากมุมขวาล่าง (9,9)
  function getGridPos(index) {
    if (index <= 8) return { row: 9 - index, col: 9 }; // ขวา: ล่างขึ้นบน (0..8)
    if (index <= 16) return { row: 1, col: 9 - (index - 8) }; // บน: ขวาไปซ้าย (9..16)
    if (index <= 24) return { row: 1 + (index - 16), col: 1 }; // ซ้าย: บนลงล่าง (17..24)
    return { row: 9, col: 1 + (index - 24) }; // ล่าง: ซ้ายไปขวา (25..31)
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString("th-TH");
  }

  function addLog(msg) {
    logsHistory.unshift(msg);
    if (logsHistory.length > 30) logsHistory.length = 30;
    const log = document.getElementById("logBox");
    const div = document.createElement("div");
    div.className = "logItem";
    div.innerHTML = msg;
    log.prepend(div);
  }

  const IMG_VER = "v=7";
  const SPECIAL_TILE_IMG = {
    start: `assets/board/tile_start.jpg?${IMG_VER}`,
    skip: `assets/board/tile_skip.jpg?${IMG_VER}`,
    gold: `assets/board/tile_gold.jpg?${IMG_VER}`,
    black: `assets/board/tile_black.jpg?${IMG_VER}`,
    robber: `assets/board/tile_robber.jpg?${IMG_VER}`,
    relic: `assets/board/tile_relic.jpg?${IMG_VER}`,
  };

  function getSpecialTileImg(tile) {
    if (tile.index === 16) return `assets/board/tile_lucky.jpg?${IMG_VER}`;
    if (tile.index === 22) return `assets/board/tile_dream.jpg?${IMG_VER}`;
    return SPECIAL_TILE_IMG[tile.type] || `assets/board/tile_start.jpg?${IMG_VER}`;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function getDeedTileImg(deedId) {
    return `assets/board/tile_deed_${pad2(deedId)}.jpg?${IMG_VER}`;
  }

  function getDeedCardImg(deedId) {
    return `assets/board/deed_${pad2(deedId)}.jpg`;
  }

  function getFateCardImg(card, kind) {
    const num = Number(String(card.id || "1").replace(/\D/g, "")) || 1;
    const clamped = Math.max(1, Math.min(25, num));
    return `assets/board/${kind === "gold" ? "gold" : "black"}_${pad2(clamped)}.jpg`;
  }

  function getFateBackImg(kind) {
    return kind === "gold" ? "assets/board/gold_back.jpg" : "assets/board/black_back.jpg";
  }

  function buildBoard() {
    const grid = document.getElementById("boardGrid");
    grid.querySelectorAll(".tile").forEach((el) => el.remove());

    BOARD_TILES.forEach((tile) => {
      const pos = getGridPos(tile.index);
      const el = document.createElement("div");
      el.className = "tile";
      el.id = `tile-${tile.index}`;
      el.style.gridRow = pos.row;
      el.style.gridColumn = pos.col;

      if (tile.type === "deed") {
        const d = DEED_BY_ID[tile.deedId];
        const artUri = getDeedTileImg(d.id);
        el.innerHTML = `
          <div class="tileBar" style="background:${d.color};">${d.id}</div>
          <img class="tileArt" src="${artUri}" alt="${d.name}" loading="lazy" />
          <div class="tileName">${d.name}</div>
          <div class="tilePrice">${fmt(d.buy)}฿</div>
          <div class="tileOwner" id="owner-${d.id}" style="display:none;"></div>
          <div class="tileTokens" id="tokens-${tile.index}"></div>
        `;
        el.onclick = () => inspectDeed(d.id);
      } else {
        el.classList.add(`special-${tile.type}`);
        const artUri = getSpecialTileImg(tile);
        el.innerHTML = `
          <img class="tileArt" src="${artUri}" alt="${tile.name}" loading="lazy" />
          <div class="tileName">${tile.short}</div>
          <div class="tileTokens" id="tokens-${tile.index}"></div>
        `;
        el.onclick = () =>
          showSimpleModal(
            "ข้อมูลช่องกระดาน",
            tile.name,
            `<div class="cardVisual"><img class="realSquareImg" src="${artUri}" alt="${tile.name}" /></div><p style="text-align:center;">${tile.desc}</p>`,
          );
      }

      grid.appendChild(el);
    });
  }

  function inspectDeed(deedId) {
    const d = DEED_BY_ID[deedId];
    const own = ownership[deedId];
    const cardImg = getDeedCardImg(d.id);
    const ownerText = own
      ? `เจ้าของ: <b>${players[own.ownerIdx].name}</b> (บ้าน ${own.houses} หลัง)`
      : "สถานะ: <b>ว่าง (ยังไม่มีเจ้าของ)</b>";
    const body = `
      <div class="cardVisual"><img class="realCardImg" src="${cardImg}" alt="โฉนด ${d.name}" /></div>
      <p style="text-align:center;margin:6px 0 0;">${ownerText}</p>
    `;
    showSimpleModal(`โฉนดหมายเลข ${d.id}`, `โฉนด ${d.name}`, body);
  }

  function showSimpleModal(tag, title, htmlBody, theme = "", onClose = null) {
    const card = document.getElementById("actionModalCard");
    card.className = `bModal ${theme}`;
    document.getElementById("actionTag").textContent = tag;
    document.getElementById("actionTitle").textContent = title;
    document.getElementById("actionBody").innerHTML = htmlBody;
    const btns = document.getElementById("actionButtons");
    btns.innerHTML = "";
    const ok = document.createElement("button");
    ok.className = "bBtn bBtnPrimary";
    ok.textContent = "ตกลง";
    ok.onclick = () => {
      document.getElementById("actionModal").style.display = "none";
      if (onClose) onClose();
    };
    btns.appendChild(ok);
    document.getElementById("actionModal").style.display = "flex";
  }

  function openActionModal({ tag, title, body, buttons, theme = "" }) {
    const card = document.getElementById("actionModalCard");
    card.className = `bModal ${theme}`;
    document.getElementById("actionTag").textContent = tag;
    document.getElementById("actionTitle").textContent = title;
    document.getElementById("actionBody").innerHTML = body;
    const btnWrap = document.getElementById("actionButtons");
    btnWrap.innerHTML = "";
    buttons.forEach((cfg) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `bBtn ${cfg.cls || "bBtnPrimary"}`;
      b.textContent = cfg.label;
      b.disabled = !!cfg.disabled;
      b.onclick = () => {
        document.getElementById("actionModal").style.display = "none";
        setQuickActions([]);
        if (cfg.onClick) cfg.onClick();
      };
      btnWrap.appendChild(b);
    });
    setQuickActions(buttons);
    document.getElementById("actionModal").style.display = "flex";
  }

  function getNetWorth(pIdx) {
    const p = players[pIdx];
    let total = p.money;
    Object.entries(ownership).forEach(([deedId, info]) => {
      if (info.ownerIdx === pIdx) {
        const d = DEED_BY_ID[Number(deedId)];
        total += d.buy + info.houses * d.houseBuy;
      }
    });
    return total;
  }

  function renderBoardState() {
    // อัปเดตหมากผู้เล่น
    BOARD_TILES.forEach((t) => {
      const box = document.getElementById(`tokens-${t.index}`);
      if (box) box.innerHTML = "";
      const tileEl = document.getElementById(`tile-${t.index}`);
      if (tileEl) tileEl.classList.remove("activeTile");
    });

    players.forEach((p, idx) => {
      if (p.bankrupt) return;
      const box = document.getElementById(`tokens-${p.pos}`);
      if (box) {
        const tok = document.createElement("span");
        const isCurrent = idx === turnIdx && !gameEnded;
        const emoji = CHAR_EMOJI[p.character] || "🧭";
        tok.className = `token pawnPiece${isCurrent ? " activePawn" : ""}`;
        tok.style.setProperty("--pawn-color", p.color);
        tok.innerHTML = `<span class="pawnEmoji">${emoji}</span><span class="pawnNum">${idx + 1}</span>`;
        tok.title = `${p.name} (ผู้เล่น ${idx + 1})`;
        box.appendChild(tok);
      }
    });

    const cur = players[turnIdx];
    if (cur && !cur.bankrupt) {
      const activeTile = document.getElementById(`tile-${cur.pos}`);
      if (activeTile) activeTile.classList.add("activeTile");
    }

    // อัปเดตป้ายเจ้าของและจำนวนบ้านบนโฉนด
    Object.values(DEED_BY_ID).forEach((d) => {
      const el = document.getElementById(`owner-${d.id}`);
      if (!el) return;
      const own = ownership[d.id];
      if (!own) {
        el.style.display = "none";
      } else {
        const owner = players[own.ownerIdx];
        el.style.display = "block";
        el.style.background = owner.color;
        el.textContent = own.houses > 0 ? `${"🏠".repeat(own.houses)}` : `P${own.ownerIdx + 1}`;
      }
    });

    // อัปเดตแผงผู้เล่น
    const pList = document.getElementById("playersList");
    pList.innerHTML = "";
    players.forEach((p, idx) => {
      const deedCount = Object.values(ownership).filter((o) => o.ownerIdx === idx).length;
      const div = document.createElement("div");
      div.className = `playerRow ${idx === turnIdx && !gameEnded ? "active" : ""} ${p.bankrupt ? "bankrupt" : ""}`;
      div.innerHTML = `
        <div class="pLeft">
          <div class="pDot" style="background:${p.color};">${idx + 1}</div>
          <div style="min-width:0;">
            <div class="pName">${p.name} ${p.isBot ? "🤖" : ""}</div>
            <div class="pMeta">โฉนด ${deedCount} ใบ • สุทธิ ${fmt(getNetWorth(idx))}฿ ${p.skip > 0 ? "• พัก 1 ตา" : ""}</div>
          </div>
        </div>
        <div class="pMoney">${fmt(p.money)}฿</div>
      `;
      pList.appendChild(div);
    });

    // อัปเดตโฉนดของตาปัจจุบัน (ระบุชื่อและตัวละครให้ชัดเจน)
    const ownedBox = document.getElementById("ownedDeedsList");
    const ownedTitle = document.getElementById("ownedDeedsTitle");
    ownedBox.innerHTML = "";
    if (cur && !cur.bankrupt) {
      if (ownedTitle) {
        const curEmoji = CHAR_EMOJI[cur.character] || "🧭";
        ownedTitle.innerHTML = `📜 โฉนดของ <span class="ownerTitleBadge" style="background:${cur.color};">${curEmoji} ${cur.name}</span>`;
      }
      const myDeeds = Object.entries(ownership)
        .filter(([, o]) => o.ownerIdx === turnIdx)
        .map(([id, o]) => ({ d: DEED_BY_ID[Number(id)], houses: o.houses }));
      if (!myDeeds.length) {
        ownedBox.textContent = "ยังไม่มีโฉนดที่ดิน";
      } else {
        myDeeds.forEach(({ d, houses }) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "deedChip";
          btn.style.borderColor = d.color;
          btn.textContent = `${d.id}. ${d.name}${houses ? ` (🏠×${houses})` : ""}`;
          btn.onclick = () => {
            if (!isMyTurnControl() || busy || gameEnded) return;
            openEmergencySellModal(d.id);
          };
          ownedBox.appendChild(btn);
        });
      }
    }

    if (cur && !gameEnded) {
      const canAct = isMyTurnControl();
      const waitNote =
        pendingAction && pendingAction.pIdx !== myOnlineIdx && onlineRole !== "local"
          ? ` (กำลังตัดสินใจ...)`
          : "";
      const label = `ตาของ: ${cur.name}${cur.isBot ? " (บอท)" : ""}${waitNote}`;
      document.getElementById("turnBanner").textContent = label;
      const selfLabel = document.getElementById("selfTurnLabel");
      if (selfLabel) selfLabel.textContent = label;

      const rollDisabled = busy || hasRolled || !canAct;
      document.getElementById("rollBtn").disabled = rollDisabled;
      const roll3d = document.getElementById("rollBtn3d");
      if (roll3d) roll3d.disabled = rollDisabled;
    }

    // อัปเดตการ์ดผู้เล่นแยกตาม 4 มุมหน้าจอในโหมด 3D
    const cornerWrap = document.getElementById("cornerHuds");
    if (cornerWrap) {
      cornerWrap.innerHTML = players
        .map((p, idx) => {
          const deeds = Object.values(ownership).filter((o) => o.ownerIdx === idx).length;
          const emoji = CHAR_EMOJI[p.character] || "🧭";
          const isAct = idx === turnIdx && !gameEnded;
          return `
            <div class="cornerCard pos-${idx % 5} ${isAct ? "active" : ""} ${p.bankrupt ? "bankrupt" : ""}">
              <div class="ccHead">
                <div class="ccAvatar" style="background:${p.color};">${emoji}</div>
                <div class="ccName">${p.name} ${p.isBot ? "🤖" : ""}</div>
              </div>
              <div class="ccMoney">${fmt(p.money)} ฿</div>
              <div class="ccMeta">โฉนด ${deeds} • คู่/คี่ ${p.oddEvenLeft ?? 3} • สุทธิ ${fmt(getNetWorth(idx))}฿</div>
            </div>
          `;
        })
        .join("");
    }

    updateDiceModeUi();

    if (window.Board3D && players.length) {
      window.Board3D.syncPlayersAndHouses(players, ownership, DEED_BY_ID);
    }

    if (onlineRole === "host") syncOnlineState();
  }

  function openEmergencySellModal(deedId) {
    const d = DEED_BY_ID[deedId];
    const own = ownership[deedId];
    if (!own || own.ownerIdx !== turnIdx) return;
    const p = players[turnIdx];
    const halfLand = Math.round(d.buy / 2);
    const buttons = [];

    if (own.houses > 0) {
      buttons.push({
        label: `ขายบ้าน 1 หลัง (+${fmt(d.houseSell)}฿)`,
        cls: "bBtnPrimary",
        onClick: () => {
          if (onlineRole === "guest") {
            window.BoardOnline.sendToHost({ type: "ACTION", action: { kind: "SELL_HOUSE", deedId } });
            return;
          }
          own.houses--;
          p.money += d.houseSell;
          addLog(`🏠 <b>${p.name}</b> ขายบ้านที่ ${d.name} ได้ +${fmt(d.houseSell)} บาท`);
          renderBoardState();
        },
      });
    } else {
      buttons.push({
        label: `ขายที่ดินฉุกเฉินครึ่งราคา (+${fmt(halfLand)}฿)`,
        cls: "bBtnWarn",
        onClick: () => {
          if (onlineRole === "guest") {
            window.BoardOnline.sendToHost({ type: "ACTION", action: { kind: "SELL_LAND", deedId } });
            return;
          }
          delete ownership[deedId];
          p.money += halfLand;
          addLog(`📜 <b>${p.name}</b> ขายที่ดิน ${d.name} ฉุกเฉินได้ +${fmt(halfLand)} บาท`);
          renderBoardState();
        },
      });
    }
    buttons.push({ label: "ยกเลิก", cls: "bBtnGhost" });

    openActionModal({
      tag: "ขายทรัพย์สินฉุกเฉิน",
      title: `จัดการโฉนด ${d.name}`,
      body: `<p>จำนวนบ้านปัจจุบัน: <b>${own.houses} หลัง</b><br>ตามกติกา: ขายบ้านได้หลังละ ${fmt(d.houseSell)} บาท / ขายที่ดินฉุกเฉินได้ครึ่งราคา (${fmt(halfLand)} บาท)</p>`,
      buttons,
    });
  }

  function checkBankruptcy(pIdx) {
    const p = players[pIdx];
    if (p.money >= 0) return false;

    // พยายามขายบ้าน/โฉนดอัตโนมัติ (เฉพาะเมื่อติดลบ)
    const myDeedIds = Object.keys(ownership).filter((id) => ownership[id].ownerIdx === pIdx);
    for (const id of myDeedIds) {
      const d = DEED_BY_ID[Number(id)];
      const own = ownership[id];
      while (own.houses > 0 && p.money < 0) {
        own.houses--;
        p.money += d.houseSell;
        addLog(`⚠️ <b>${p.name}</b> ขายบ้านที่ ${d.name} อัตโนมัติ (+${fmt(d.houseSell)}฿)`);
      }
      if (p.money < 0) {
        delete ownership[id];
        const half = Math.round(d.buy / 2);
        p.money += half;
        addLog(`⚠️ <b>${p.name}</b> ขายโฉนด ${d.name} ครึ่งราคา (+${fmt(half)}฿)`);
      }
      if (p.money >= 0) break;
    }

    if (p.money < 0) {
      p.bankrupt = true;
      p.money = 0;
      addLog(`💥 <b>${p.name}</b> ล้มละลายและออกจากเกม!`);
      window.GameAudio.playFx("boom");
      const alive = players.filter((x) => !x.bankrupt);
      if (alive.length <= 1) {
        finishGame("last_standing");
      }
      return true;
    }
    return false;
  }

  function movePlayer(pIdx, steps, onArrived) {
    const p = players[pIdx];
    const dir = steps >= 0 ? 1 : -1;
    let remaining = Math.abs(steps);

    const stepTick = () => {
      if (remaining <= 0) {
        renderBoardState();
        onArrived();
        return;
      }
      const prevPos = p.pos;
      p.pos = (p.pos + dir + BOARD_TILES.length) % BOARD_TILES.length;
      if (dir > 0 && p.pos === 0 && prevPos !== 0) {
        const passBonus = getPassStartBonus();
        p.money += passBonus;
        addLog(`🚩 <b>${p.name}</b> ผ่านจุด Start รับเบี้ยเลี้ยง +${fmt(passBonus)} บาท!`);
        window.GameAudio.playFx("lotus");
      }
      remaining--;
      renderBoardState();
      setTimeout(stepTick, 160);
    };
    stepTick();
  }

  function handleTileLanding(pIdx) {
    const p = players[pIdx];
    const tile = BOARD_TILES[p.pos];

    const finishLanding = () => {
      pendingAction = null;
      busy = false;
      checkBankruptcy(pIdx);
      renderBoardState();
      if (!gameEnded) {
        setTimeout(nextTurn, p.isBot ? 750 : 650);
      }
    };

    if (tile.type === "start") {
      addLog(`🚩 <b>${p.name}</b> หยุดที่จุดเริ่มต้น วัดราชบูรณะ`);
      finishLanding();
      return;
    }

    if (tile.type === "skip") {
      p.skip = 1;
      addLog(`⛩️ <b>${p.name}</b> เที่ยวงานกฐินวัดเขมา หยุดเดิน 1 ตา`);
      window.GameAudio.playFx("open");
      finishLanding();
      return;
    }

    if (tile.type === "robber") {
      p.money -= 3000;
      addLog(`🦹 <b>${p.name}</b> ถูกโจรปล้นเสียเงิน -3,000 บาท!`);
      window.GameAudio.playFx("bad");
      finishLanding();
      return;
    }

    if (tile.type === "relic") {
      p.money += 2500;
      addLog(`🪷 <b>${p.name}</b> โชคดีพบพระธาตุในดอกบัว รับโบนัส +2,500 บาท!`);
      window.GameAudio.playFx("win");
      finishLanding();
      return;
    }

    if (tile.type === "gold" || tile.type === "black") {
      drawFateCard(pIdx, tile.type, finishLanding);
      return;
    }

    if (tile.type === "deed") {
      const d = DEED_BY_ID[tile.deedId];
      const own = ownership[d.id];

      // 1) ที่ดินว่าง -> รองรับกติกาจากหลังบ้าน (hybrid / strict / optional)
      const qMode = getQuizMode();
      const qBonus = getQuizBonus();
      const buyDiscPct = getBuyDiscountPct();
      const rentDiscPct = getRentDiscountPct();

      if (!own) {
        if (p.isBot) {
          const botCorrect = Math.random() < 0.65;
          if (qMode !== "optional") {
            if (botCorrect && qBonus > 0) {
              p.money += qBonus;
              addLog(`🤖 <b>${p.name}</b> ตอบคำถามที่ ${d.name} ถูก! รับโบนัส +${fmt(qBonus)}฿`);
            } else if (!botCorrect) {
              addLog(`🤖 <b>${p.name}</b> ตอบคำถามที่ ${d.name} ผิด`);
            }
          }
          const botPrice = botCorrect && qMode !== "optional" ? Math.round(d.buy * (1 - buyDiscPct / 100)) : d.buy;
          if ((qMode !== "strict" || botCorrect) && p.money >= botPrice + 1200) {
            p.money -= botPrice;
            ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
            addLog(`📜 <b>${p.name}</b> ซื้อโฉนด ${d.name} (${fmt(botPrice)}฿)`);
            window.GameAudio.playFx("ok");
          } else {
            addLog(`➡️ <b>${p.name}</b> ผ่านโฉนด ${d.name}`);
          }
          finishLanding();
          return;
        }

        // ถ้าเป็นโหมดออนไลน์และเป็นตาของ Guest -> ส่ง pendingAction ให้เครื่อง Guest ตัดสินใจ
        if (onlineRole === "host" && pIdx !== myOnlineIdx) {
          pendingAction = { kind: "buy_deed", pIdx, deedId: d.id, key: `buy-${d.id}-${Date.now()}` };
          renderBoardState();
          return;
        }

        const buyArt = getDeedCardImg(d.id);
        const discountBuy = Math.round(d.buy * (1 - buyDiscPct / 100));
        const stageQ = findStageQuestion(d.name);

        const openBuyChoiceModal = (priceToPay, headerNote) => {
          openActionModal({
            tag: `โฉนดหมายเลข ${d.id}`,
            title: `ถึง ${d.name} (ที่ดินว่าง)`,
            body: `
              <div class="cardVisual"><img class="realCardImg" src="${buyArt}" alt="โฉนด ${d.name}" /></div>
              <p style="text-align:center;margin:8px 0 0;">${headerNote}<br>เงินคงเหลือ: <b>${fmt(p.money)} บาท</b></p>
            `,
            buttons: [
              {
                label: `ซื้อที่ดิน (-${fmt(priceToPay)}฿)`,
                cls: "bBtnPrimary",
                disabled: p.money < priceToPay,
                onClick: () => {
                  p.money -= priceToPay;
                  ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
                  addLog(`📜 <b>${p.name}</b> ซื้อโฉนด ${d.name} (${fmt(priceToPay)}฿)`);
                  window.GameAudio.playFx("ok");
                  finishLanding();
                },
              },
              {
                label: "ไม่ซื้อ / ผ่าน",
                cls: "bBtnGhost",
                onClick: () => {
                  addLog(`➡️ <b>${p.name}</b> ไม่ซื้อโฉนด ${d.name}`);
                  finishLanding();
                },
              },
            ],
          });
        };

        // โหมดผสม (hybrid) หรือโหมดเข้มข้น (strict): เด้งคำถามก่อนทันทีเมื่อตกช่องโฉนด
        if ((qMode === "hybrid" || qMode === "strict") && stageQ) {
          openLiteratureQuizModal(
            stageQ,
            `ด่านคำถามประจำโฉนด: ${d.name}`,
            `ถูก +${fmt(qBonus)}฿ & ลด ${buyDiscPct}%`,
            (isOk, ansText) => {
              if (isOk) {
                if (qBonus > 0) p.money += qBonus;
                addLog(`✅ <b>${p.name}</b> ตอบถูกที่ ${d.name}! รับโบนัส +${fmt(qBonus)}฿ และสิทธิ์ลดราคา ${buyDiscPct}%`);
                window.GameAudio.playFx("win");
                renderBoardState();
                openBuyChoiceModal(
                  discountBuy,
                  `✅ ตอบถูก! รับโบนัส +${fmt(qBonus)}฿ และซื้อได้ในราคาลด ${buyDiscPct}% (<b>${fmt(discountBuy)}฿</b>)`,
                );
              } else {
                addLog(`❌ <b>${p.name}</b> ตอบผิดที่ ${d.name} (เฉลย: ${ansText})`);
                window.GameAudio.playFx("bad");
                if (qMode === "strict") {
                  showSimpleModal(
                    "โหมดเข้มข้น",
                    `ตอบไม่ถูกต้อง (${d.name})`,
                    `<p style="text-align:center;">เฉลยที่ถูกต้องคือ: <b>${ansText}</b><br>หมดสิทธิ์ซื้อที่ดินในตานี้</p>`,
                    "",
                    finishLanding,
                  );
                } else {
                  openBuyChoiceModal(
                    d.buy,
                    `❌ ตอบผิด (เฉลย: <b>${ansText}</b>) • ยังสามารถซื้อได้ในราคาเต็ม <b>${fmt(d.buy)}฿</b>`,
                  );
                }
              }
            },
          );
          return;
        }

        const buyButtons = [
          {
            label: `ซื้อเต็มราคา (-${fmt(d.buy)}฿)`,
            cls: "bBtnPrimary",
            disabled: p.money < d.buy,
            onClick: () => {
              p.money -= d.buy;
              ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
              addLog(`📜 <b>${p.name}</b> ซื้อโฉนด ${d.name} (${fmt(d.buy)}฿)`);
              window.GameAudio.playFx("ok");
              finishLanding();
            },
          },
        ];
        if (stageQ && p.money >= discountBuy) {
          buyButtons.push({
            label: `📚 ตอบคำถามลด ${buyDiscPct}% (${fmt(discountBuy)}฿)`,
            cls: "bBtnSecondary",
            onClick: () => {
              openLiteratureQuizModal(stageQ, `ตอบคำถามชิงส่วนลด: ${d.name}`, `ลดราคา ${buyDiscPct}%`, (isOk, ansText) => {
                if (isOk) {
                  p.money -= discountBuy;
                  ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
                  addLog(`✅ <b>${p.name}</b> ตอบถูก! ซื้อโฉนด ${d.name} ลด ${buyDiscPct}% เหลือ ${fmt(discountBuy)}฿`);
                  window.GameAudio.playFx("win");
                } else {
                  addLog(`❌ <b>${p.name}</b> ตอบผิด (เฉลย: ${ansText}) ไม่ได้รับส่วนลด`);
                  window.GameAudio.playFx("bad");
                }
                finishLanding();
              });
            },
          });
        }
        buyButtons.push({
          label: "ไม่ซื้อ / ผ่าน",
          cls: "bBtnGhost",
          onClick: () => {
            addLog(`➡️ <b>${p.name}</b> ไม่ซื้อโฉนด ${d.name}`);
            finishLanding();
          },
        });

        openActionModal({
          tag: `โฉนดหมายเลข ${d.id}`,
          title: `ถึง ${d.name} (ที่ดินว่าง)`,
          body: `
            <div class="cardVisual"><img class="realCardImg" src="${buyArt}" alt="โฉนด ${d.name}" /></div>
            <p style="text-align:center;margin:8px 0 0;">คุณต้องการซื้อโฉนดนี้หรือไม่? (เงินคงเหลือ: <b>${fmt(p.money)} บาท</b>)</p>
          `,
          buttons: buyButtons,
        });
        return;
      }

      // 2) ที่ดินของตัวเอง -> สร้างบ้านเพิ่ม (สูงสุด 4 หลัง) + รองรับคำถามรับโบนัส/ส่วนลด
      if (own.ownerIdx === pIdx) {
        if (own.houses >= 4) {
          addLog(`🏘️ <b>${p.name}</b> แวะตรวจเยี่ยมบ้าน 4 หลังที่ ${d.name}`);
          finishLanding();
          return;
        }
        if (p.isBot) {
          if (p.money >= d.houseBuy + 2000) {
            p.money -= d.houseBuy;
            own.houses++;
            addLog(`🏠 <b>${p.name}</b> สร้างบ้านหลังที่ ${own.houses} ที่ ${d.name} (-${fmt(d.houseBuy)}฿)`);
            window.GameAudio.playFx("ok");
          }
          finishLanding();
          return;
        }
        if (onlineRole === "host" && pIdx !== myOnlineIdx) {
          pendingAction = { kind: "build_house", pIdx, deedId: d.id, key: `build-${d.id}-${Date.now()}` };
          renderBoardState();
          return;
        }

        const buildArt = getDeedCardImg(d.id);
        const discHouse = Math.round(d.houseBuy * (1 - buyDiscPct / 100));
        const openBuildChoice = (cost, note) => {
          openActionModal({
            tag: "ที่ดินของคุณเอง",
            title: `สร้างบ้านที่ ${d.name}`,
            body: `<div class="cardVisual"><img class="realCardImg" src="${buildArt}" alt="โฉนด ${d.name}" /></div><p style="text-align:center;">${note}<br>บ้านปัจจุบัน: <b>${own.houses} / 4 หลัง</b> → ค่าเช่าจะเพิ่มเป็น <b>${fmt(d.rent[own.houses + 1])} บาท</b></p>`,
            buttons: [
              {
                label: `สร้างบ้าน +1 (-${fmt(cost)}฿)`,
                cls: "bBtnPrimary",
                disabled: p.money < cost,
                onClick: () => {
                  p.money -= cost;
                  own.houses++;
                  addLog(`🏠 <b>${p.name}</b> สร้างบ้านหลังที่ ${own.houses} ที่ ${d.name} (-${fmt(cost)}฿)`);
                  window.GameAudio.playFx("ok");
                  finishLanding();
                },
              },
              { label: "ยังไม่สร้าง", cls: "bBtnGhost", onClick: finishLanding },
            ],
          });
        };

        const buildQ = findStageQuestion(d.name);
        if ((qMode === "hybrid" || qMode === "strict") && buildQ) {
          openLiteratureQuizModal(
            buildQ,
            `ตอบคำถามสร้างบ้านที่ ${d.name}`,
            `ถูก +${fmt(qBonus)}฿ & ลด ${buyDiscPct}%`,
            (isOk, ansText) => {
              if (isOk) {
                if (qBonus > 0) p.money += qBonus;
                addLog(`✅ <b>${p.name}</b> ตอบถูก! รับโบนัส +${fmt(qBonus)}฿ และสร้างบ้านลด ${buyDiscPct}%`);
                window.GameAudio.playFx("win");
                renderBoardState();
                openBuildChoice(discHouse, `✅ ตอบถูก! สร้างบ้านลด ${buyDiscPct}% เหลือ <b>${fmt(discHouse)}฿</b>`);
              } else {
                addLog(`❌ <b>${p.name}</b> ตอบผิดที่ ${d.name} (เฉลย: ${ansText})`);
                window.GameAudio.playFx("bad");
                if (qMode === "strict") {
                  showSimpleModal(
                    "โหมดเข้มข้น",
                    `ตอบไม่ถูกต้อง (${d.name})`,
                    `<p style="text-align:center;">เฉลย: <b>${ansText}</b><br>ยังไม่สามารถสร้างบ้านในตานี้</p>`,
                    "",
                    finishLanding,
                  );
                } else {
                  openBuildChoice(d.houseBuy, `❌ ตอบผิด (เฉลย: <b>${ansText}</b>) • สร้างบ้านราคาปกติ <b>${fmt(d.houseBuy)}฿</b>`);
                }
              }
            },
          );
          return;
        }

        openBuildChoice(d.houseBuy, `สร้างเพิ่ม 1 หลังใช้เงิน <b>${fmt(d.houseBuy)} บาท</b>`);
        return;
      }

      // 3) ที่ดินของคนอื่น -> รองรับเด้งคำถามลดค่าเช่า (ตามค่าหลังบ้าน)
      const owner = players[own.ownerIdx];
      const rent = d.rent[own.houses];
      const discountedRent = Math.round(rent * (1 - rentDiscPct / 100));
      const payRentNow = (amount, note) => {
        p.money -= amount;
        if (!owner.bankrupt) owner.money += amount;
        addLog(`💸 <b>${p.name}</b> ${note} ${d.name} ให้ <b>${owner.name}</b> จำนวน ${fmt(amount)} บาท`);
        window.GameAudio.playFx(amount === 0 ? "win" : "bad");
        finishLanding();
      };

      const rentStageQ = findStageQuestion(d.name);
      if (p.isBot || !rentStageQ) {
        if (p.isBot && qMode !== "optional" && Math.random() < 0.65) {
          payRentNow(discountedRent, `ตอบถูก! ลดค่าเช่า ${rentDiscPct}%`);
        } else {
          payRentNow(rent, "จ่ายค่าเช่า");
        }
        return;
      }

      if (onlineRole === "host" && pIdx !== myOnlineIdx) {
        pendingAction = { kind: "pay_rent", pIdx, deedId: d.id, key: `rent-${d.id}-${Date.now()}` };
        renderBoardState();
        return;
      }

      if (qMode === "hybrid" || qMode === "strict") {
        openLiteratureQuizModal(
          rentStageQ,
          `ตกที่ดินของ ${owner.name} (${d.name})`,
          `ตอบถูกลดค่าเช่า ${rentDiscPct}%`,
          (isOk, ansText) => {
            if (isOk) {
              window.GameAudio.playFx("win");
              payRentNow(discountedRent, `ตอบถูก! จ่ายค่าเช่าลด ${rentDiscPct}%`);
            } else {
              addLog(`❌ <b>${p.name}</b> ตอบผิด (เฉลย: ${ansText}) จ่ายค่าเช่าเต็มจำนวน`);
              payRentNow(rent, "จ่ายค่าเช่าเต็มจำนวน");
            }
          },
        );
        return;
      }

      openActionModal({
        tag: `ที่ดินของ ${owner.name}`,
        title: `ต้องจ่ายค่าเช่า ${d.name}`,
        body: `
          <div class="cardVisual"><img class="realCardImg" src="${getDeedCardImg(d.id)}" alt="โฉนด ${d.name}" /></div>
          <p style="text-align:center;">ค่าเช่าปกติ <b>${fmt(rent)} บาท</b> (บ้าน ${own.houses} หลัง)<br>ตอบคำถามวรรณคดีถูก <b>ลดค่าเช่า ${rentDiscPct}% (เหลือ ${fmt(discountedRent)} บาท)</b>!</p>
        `,
        buttons: [
          {
            label: `📚 ตอบคำถามลดค่าเช่า ${rentDiscPct}% (${fmt(discountedRent)}฿)`,
            cls: "bBtnSecondary",
            onClick: () => {
              openLiteratureQuizModal(rentStageQ, `ตอบคำถามลดค่าเช่า: ${d.name}`, `ลดค่าเช่า ${rentDiscPct}%`, (isOk, ansText) => {
                if (isOk) {
                  window.GameAudio.playFx("win");
                  payRentNow(discountedRent, `ตอบถูก! จ่ายค่าเช่าลด ${rentDiscPct}%`);
                } else {
                  addLog(`❌ <b>${p.name}</b> ตอบผิด (เฉลย: ${ansText}) จ่ายค่าเช่าเต็มจำนวน`);
                  payRentNow(rent, "จ่ายค่าเช่าเต็มจำนวน");
                }
              });
            },
          },
          {
            label: `จ่ายเต็มจำนวน (-${fmt(rent)}฿)`,
            cls: "bBtnWarn",
            onClick: () => payRentNow(rent, "จ่ายค่าเช่า"),
          },
        ],
      });
    }
  }

  function drawFateCard(pIdx, kind, onDone) {
    const p = players[pIdx];
    const pool = kind === "gold" ? GOLD_CARDS : BLACK_CARDS;
    const card = pool[Math.floor(Math.random() * pool.length)];
    const eff = card.board;

    const applyEffect = () => {
      if (eff.type === "money") {
        p.money += eff.value;
        addLog(`${kind === "gold" ? "🟨" : "⬛"} <b>${p.name}</b> จั่วการ์ด ${card.id}: ${card.text}`);
        onDone();
      } else if (eff.type === "skip") {
        p.skip = eff.value;
        addLog(`⬛ <b>${p.name}</b> จั่วการ์ด ${card.id}: หยุดเดิน ${eff.value} ตา`);
        onDone();
      } else if (eff.type === "collectAll") {
        players.forEach((other, i) => {
          if (i !== pIdx && !other.bankrupt) {
            other.money -= eff.value;
            p.money += eff.value;
            checkBankruptcy(i);
          }
        });
        addLog(`🟨 <b>${p.name}</b> จั่วการ์ด ${card.id}: เก็บเงินจากเพื่อนคนละ ${fmt(eff.value)}฿`);
        onDone();
      } else if (eff.type === "payAll") {
        players.forEach((other, i) => {
          if (i !== pIdx && !other.bankrupt) {
            p.money -= eff.value;
            other.money += eff.value;
          }
        });
        addLog(`⬛ <b>${p.name}</b> จั่วการ์ด ${card.id}: จ่ายให้เพื่อนคนละ ${fmt(eff.value)}฿`);
        onDone();
      } else if (eff.type === "goto") {
        p.pos = eff.value;
        addLog(`⬛ <b>${p.name}</b> จั่วการ์ด ${card.id}: กลับไปจุดเริ่มต้น`);
        onDone();
      } else if (eff.type === "move") {
        addLog(`${kind === "gold" ? "🟨" : "⬛"} <b>${p.name}</b> จั่วการ์ด ${card.id}: ${card.text}`);
        movePlayer(pIdx, eff.value, () => handleTileLanding(pIdx));
      } else {
        onDone();
      }
    };

    window.GameAudio.playFx(kind === "gold" ? "win" : "bad");
    if (p.isBot) {
      applyEffect();
      return;
    }

    if (onlineRole === "host" && pIdx !== myOnlineIdx) {
      pendingAction = { kind: "fate_card", pIdx, cardKind: kind, cardId: card.id, key: `card-${card.id}-${Date.now()}` };
      renderBoardState();
      return;
    }

    const cardFrontUri = getFateCardImg(card, kind);
    const cardBackUri = getFateBackImg(kind);
    openActionModal({
      tag: kind === "gold" ? "✨ การ์ดสมถวิล ยินดีชุลีกร ✨" : "⚡ การ์ดตกอับ อัปประมาณ ⚡",
      title: `${kind === "gold" ? "การ์ดสีทอง" : "การ์ดสีดำ"} (${card.id})`,
      theme: kind === "gold" ? "goldTheme" : "blackTheme",
      body: `
        <div class="cardVisual cardPair">
          <img class="realCardImg miniBack" src="${cardBackUri}" alt="ปกการ์ด" />
          <img class="realCardImg" src="${cardFrontUri}" alt="หน้าการ์ด ${card.id}" />
        </div>
        <div style="text-align:center;"><button type="button" id="bCardSpeakBtn" class="bSpeakBtn">🔊 ฟังเสียงอ่านคำประพันธ์</button></div>
        <p style="text-align:center;margin:4px 0 0;"><b>ผลในเกม: ${card.text}</b></p>
      `,
      buttons: [
        {
          label: "รับผลการ์ด",
          cls: "bBtnPrimary",
          onClick: () => {
            if (window.GameSpeech) window.GameSpeech.stop();
            applyEffect();
          },
        },
      ],
    });
    const spBtn = document.getElementById("bCardSpeakBtn");
    if (spBtn) {
      spBtn.onclick = () => {
        if (window.GameSpeech) window.GameSpeech.speak(`${card.verse} ${card.text}`);
      };
    }
  }

  function rollDice(requestedMode = null) {
    if (onlineRole === "guest") {
      if (isMyTurnControl() && !busy && !hasRolled) {
        window.BoardOnline.sendToHost({ type: "ACTION", action: { kind: "ROLL", diceMode } });
        diceMode = "normal";
        updateDiceModeUi();
      }
      return;
    }
    if (busy || hasRolled || gameEnded) return;
    const p = players[turnIdx];
    const modeToUse = requestedMode || (p.isBot ? "normal" : diceMode);
    diceMode = "normal";
    busy = true;
    hasRolled = true;
    setQuickActions([]);
    renderBoardState();

    const diceBox = document.getElementById("diceBox");
    const diceBox3d = document.getElementById("diceBox3d");
    diceBox.classList.add("rolling");
    window.GameAudio.playFx("open");

    let ticks = 0;
    const anim = setInterval(() => {
      const r = Math.floor(Math.random() * 6) + 1;
      diceBox.textContent = r;
      if (diceBox3d) diceBox3d.textContent = r;
      ticks++;
      if (ticks >= 8) {
        clearInterval(anim);
        diceBox.classList.remove("rolling");
        let rolled = Math.floor(Math.random() * 6) + 1;
        let modeNote = "";
        if (modeToUse === "even" && (p.oddEvenLeft ?? 0) > 0) {
          rolled = [2, 4, 6][Math.floor(Math.random() * 3)];
          p.oddEvenLeft--;
          modeNote = " (เลือกคู่ ⚡)";
        } else if (modeToUse === "odd" && (p.oddEvenLeft ?? 0) > 0) {
          rolled = [1, 3, 5][Math.floor(Math.random() * 3)];
          p.oddEvenLeft--;
          modeNote = " (เลือกคี่ ⚡)";
        }
        diceBox.textContent = rolled;
        if (diceBox3d) diceBox3d.textContent = rolled;
        addLog(`🎲 <b>${p.name}</b> ทอยได้ <b>${rolled}</b> แต้ม${modeNote}`);
        movePlayer(turnIdx, rolled, () => handleTileLanding(turnIdx));
      }
    }, 70);
  }

  function nextTurn() {
    if (onlineRole === "guest") {
      if (isMyTurnControl() && hasRolled && !busy) {
        window.BoardOnline.sendToHost({ type: "ACTION", action: { kind: "END_TURN" } });
      }
      return;
    }
    if (gameEnded) return;
    hasRolled = false;
    busy = false;
    let tries = 0;
    do {
      turnIdx = (turnIdx + 1) % players.length;
      tries++;
    } while (players[turnIdx].bankrupt && tries <= players.length);

    const cur = players[turnIdx];
    if (cur.skip > 0) {
      cur.skip--;
      addLog(`⏸️ <b>${cur.name}</b> พัก 1 ตา ข้ามไปผู้เล่นถัดไป`);
      renderBoardState();
      setTimeout(nextTurn, 700);
      return;
    }

    renderBoardState();
    saveBoardState();
    if (cur.isBot) {
      setTimeout(rollDice, 700);
    }
  }

  function finishGame(reason = "manual") {
    if (gameEnded) return;
    gameEnded = true;
    clearBoardSave();
    if (timerInterval) clearInterval(timerInterval);
    window.GameAudio.playFx("win");

    const ranked = players
      .map((p, idx) => ({ ...p, netWorth: getNetWorth(idx), deeds: Object.values(ownership).filter((o) => o.ownerIdx === idx).length }))
      .sort((a, b) => b.netWorth - a.netWorth);

    const box = document.getElementById("rankingBox");
    winnerSummary = ranked.map((p) => ({ name: p.name, isBot: p.isBot, deeds: p.deeds, netWorth: p.netWorth }));
    if (onlineRole === "host") syncOnlineState();
    box.innerHTML = ranked
      .map(
        (p, i) => `
        <div class="rankItem ${i === 0 ? "first" : ""}">
          <div><b>อันดับ ${i + 1}:</b> ${p.name} ${p.isBot ? "🤖" : ""} (โฉนด ${p.deeds} ใบ)</div>
          <div><b>${fmt(p.netWorth)} บาท</b></div>
        </div>`,
      )
      .join("");

    document.getElementById("winnerModal").style.display = "flex";

    // ส่งผลผู้ชนะลง Google Sheet เดียวกัน (ระบุโหมดบอร์ดเกม)
    const winner = ranked[0];
    const statusEl = document.getElementById("boardSheetStatus");
    window.GameSheets.submitResult(
      {
        name: `[บอร์ดเกม] ${winner.name}`,
        room: roomName || "-",
        no: `ผู้เล่น ${players.length} คน`,
        score: winner.netWorth,
        maxScore: winner.netWorth,
        pct: 100,
        assessment: "ผู้ชนะบอร์ดเกม",
        stagesCleared: winner.deeds,
        totalStages: 24,
        correctCount: winner.deeds,
        totalLotusCollected: 0,
        livesRemaining: 1,
        reason: reason === "time_up" ? "completed" : "completed",
      },
      (state, msg) => {
        statusEl.textContent = msg;
        statusEl.className = `bSheetStatus ${state}`;
      },
    );
  }

  // สร้างฟอร์มชื่อผู้เล่น + เลือกตัวละคร 3D ตามจำนวนที่เลือก
  function renderPlayerSetupInputs() {
    const count = Number(document.getElementById("playerCount").value);
    const wrap = document.getElementById("playerSetupRows");
    const chars = (window.Board3D && window.Board3D.CHARACTER_CATALOG) || [
      { id: "sunthorn", label: "🙏 สุนทรภู่" },
      { id: "explorer", label: "🧳 นักเดินทาง" },
      { id: "cat", label: "🐱 แมวส้ม" },
      { id: "elephant", label: "🐘 ช้างน้อย" },
      { id: "frog", label: "🐸 กบใบบัว" },
      { id: "rabbit", label: "🐰 กระต่ายขาว" },
    ];
    wrap.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const charOpts = chars
        .map((c, ci) => `<option value="${c.id}" ${ci === i % chars.length ? "selected" : ""}>${c.label}</option>`)
        .join("");
      const row = document.createElement("div");
      row.className = "playerSetupRow";
      row.innerHTML = `
        <div class="pDot" style="background:${PLAYER_COLORS[i]};">${i + 1}</div>
        <input type="text" id="pName-${i}" value="ผู้เล่น ${i + 1}" placeholder="ชื่อผู้เล่น ${i + 1}" />
        <select id="pChar-${i}" title="เลือกตัวละคร 3D">${charOpts}</select>
        <select id="pType-${i}">
          <option value="human" ${i === 0 ? "selected" : ""}>ผู้เล่น (คน)</option>
          <option value="bot" ${i > 0 ? "selected" : ""}>บอท AI</option>
        </select>
      `;
      wrap.appendChild(row);
    }
  }

  function startTimer(minutes) {
    const badge = document.getElementById("timerBadge");
    if (!minutes) {
      badge.textContent = "⏱️ ไม่จำกัดเวลา";
      return;
    }
    timerSeconds = minutes * 60;
    const updateLabel = () => {
      const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
      const s = String(timerSeconds % 60).padStart(2, "0");
      badge.textContent = `⏱️ เหลือเวลา ${m}:${s}`;
    };
    updateLabel();
    timerInterval = setInterval(() => {
      timerSeconds--;
      updateLabel();
      if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        finishGame("time_up");
      }
    }, 1000);
  }

  document.getElementById("playerCount").onchange = renderPlayerSetupInputs;
  document.getElementById("startBoardBtn").onclick = () => {
    const count = Number(document.getElementById("playerCount").value);
    roomName = document.getElementById("boardRoom").value.trim() || "-";
    if (/^\d+\/\d+$/.test(roomName)) roomName = `ม.${roomName}`;
    const minutes = Number(document.getElementById("timeLimit").value);

    players = [];
    for (let i = 0; i < count; i++) {
      const name = document.getElementById(`pName-${i}`).value.trim() || `ผู้เล่น ${i + 1}`;
      const isBot = document.getElementById(`pType-${i}`).value === "bot";
      const charEl = document.getElementById(`pChar-${i}`);
      const character = charEl ? charEl.value : "sunthorn";
      players.push({
        name,
        isBot,
        character,
        oddEvenLeft: getOddEvenUses(),
        color: PLAYER_COLORS[i],
        money: getStartMoney(),
        pos: 0,
        skip: 0,
        bankrupt: false,
      });
    }
    ownership = {};
    turnIdx = 0;
    hasRolled = false;
    busy = false;
    gameEnded = false;

    document.getElementById("setupModal").style.display = "none";
    document.getElementById("logBox").innerHTML = "";
    addLog("🎉 เริ่มเกมการเดินทางสู่เจดีย์ภูเขาทอง! แจกเงินเริ่มต้นคนละ 10,000 บาท");
    startTimer(minutes);
    renderBoardState();
    if (players[0].isBot) setTimeout(rollDice, 700);
  };

  document.getElementById("rollBtn").onclick = () => rollDice();
  const rollBtn3d = document.getElementById("rollBtn3d");
  if (rollBtn3d) rollBtn3d.onclick = () => rollDice();

  document.querySelectorAll(".dmBtn").forEach((btn) => {
    btn.onclick = () => {
      if (btn.disabled) return;
      diceMode = btn.dataset.dmode || "normal";
      updateDiceModeUi();
    };
  });
  document.getElementById("finishBoardBtn").onclick = () => {
    if (!players.length || gameEnded) return;
    finishGame("manual");
  };
  document.getElementById("boardRulesBtn").onclick = () => {
    document.getElementById("rulesModal").style.display = "flex";
  };
  document.getElementById("closeRulesBtn").onclick = () => {
    document.getElementById("rulesModal").style.display = "none";
  };
  document.getElementById("boardSoundBtn").onclick = () => {
    const on = window.GameAudio.toggleFx();
    document.getElementById("boardSoundBtn").textContent = on ? "🔊 เสียง ON" : "🔇 เสียง OFF";
  };
  document.getElementById("playAgainBoardBtn").onclick = () => {
    if (window.BoardOnline) window.BoardOnline.destroy();
    window.location.href = "board.html";
  };

  // =========================================================
  // ระบบห้องออนไลน์ (Host รับคำสั่งจาก Guest + Guest ซิงก์สถานะจาก Host)
  // =========================================================
  function executeGuestAction(pIdx, action) {
    if (onlineRole !== "host" || !action || gameEnded) return;
    const p = players[pIdx];
    if (!p || p.bankrupt) return;

    if (action.kind === "ROLL" && pIdx === turnIdx && !busy && !hasRolled) {
      rollDice(action.diceMode || "normal");
      return;
    }
    if (action.kind === "END_TURN" && pIdx === turnIdx && hasRolled && !busy) {
      nextTurn();
      return;
    }
    if (action.kind === "SELL_HOUSE" && pIdx === turnIdx) {
      const own = ownership[action.deedId];
      const d = DEED_BY_ID[action.deedId];
      if (own && own.ownerIdx === pIdx && own.houses > 0 && d) {
        own.houses--;
        p.money += d.houseSell;
        addLog(`🏠 <b>${p.name}</b> ขายบ้านที่ ${d.name} ได้ +${fmt(d.houseSell)} บาท`);
        renderBoardState();
      }
      return;
    }
    if (action.kind === "SELL_LAND" && pIdx === turnIdx) {
      const own = ownership[action.deedId];
      const d = DEED_BY_ID[action.deedId];
      if (own && own.ownerIdx === pIdx && own.houses === 0 && d) {
        delete ownership[action.deedId];
        const half = Math.round(d.buy / 2);
        p.money += half;
        addLog(`📜 <b>${p.name}</b> ขายที่ดิน ${d.name} ฉุกเฉินได้ +${fmt(half)} บาท`);
        renderBoardState();
      }
      return;
    }

    if (!pendingAction || pendingAction.pIdx !== pIdx) return;
    const pa = pendingAction;
    pendingAction = null;

    const doneGuestStep = () => {
      busy = false;
      checkBankruptcy(pIdx);
      renderBoardState();
      if (!gameEnded) {
        setTimeout(nextTurn, 650);
      }
    };

    if (pa.kind === "buy_deed") {
      const d = DEED_BY_ID[pa.deedId];
      if (action.choice === "BUY_FULL" && p.money >= d.buy && !ownership[d.id]) {
        p.money -= d.buy;
        ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
        addLog(`📜 <b>${p.name}</b> ซื้อโฉนด ${d.name} (${fmt(d.buy)}฿)`);
        window.GameAudio.playFx("ok");
      } else if (action.choice === "BUY_DISCOUNT_WIN" && !ownership[d.id]) {
        const disc = Math.round(d.buy * 0.7);
        if (p.money >= disc) {
          p.money -= disc;
          ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
          addLog(`✅ <b>${p.name}</b> ตอบถูก! ซื้อโฉนด ${d.name} ลด 30% เหลือ ${fmt(disc)}฿`);
          window.GameAudio.playFx("win");
        }
      } else if (action.choice === "BUY_DISCOUNT_FAIL") {
        addLog(`❌ <b>${p.name}</b> ตอบผิดที่ ${d.name} ไม่ได้รับส่วนลด`);
        window.GameAudio.playFx("bad");
      } else {
        addLog(`➡️ <b>${p.name}</b> ไม่ซื้อโฉนด ${d.name}`);
      }
      doneGuestStep();
      return;
    }

    if (pa.kind === "build_house") {
      const d = DEED_BY_ID[pa.deedId];
      const own = ownership[d.id];
      if (action.choice === "BUILD" && own && own.ownerIdx === pIdx && own.houses < 4 && p.money >= d.houseBuy) {
        p.money -= d.houseBuy;
        own.houses++;
        addLog(`🏠 <b>${p.name}</b> สร้างบ้านหลังที่ ${own.houses} ที่ ${d.name}`);
        window.GameAudio.playFx("ok");
      }
      doneGuestStep();
      return;
    }

    if (pa.kind === "pay_rent") {
      const d = DEED_BY_ID[pa.deedId];
      const own = ownership[d.id];
      if (own) {
        const owner = players[own.ownerIdx];
        const fullRent = d.rent[own.houses];
        const amt = action.choice === "HALF" ? Math.round(fullRent / 2) : fullRent;
        p.money -= amt;
        if (!owner.bankrupt) owner.money += amt;
        addLog(`💸 <b>${p.name}</b> ${action.choice === "HALF" ? "ตอบถูก! จ่ายค่าเช่าครึ่งราคา" : "จ่ายค่าเช่า"} ${d.name} ให้ <b>${owner.name}</b> ${fmt(amt)}฿`);
        window.GameAudio.playFx(action.choice === "HALF" ? "win" : "bad");
      }
      doneGuestStep();
      return;
    }

    if (pa.kind === "fate_card") {
      const pool = pa.cardKind === "gold" ? GOLD_CARDS : BLACK_CARDS;
      const card = pool.find((c) => c.id === pa.cardId);
      if (card) {
        const eff = card.board;
        if (eff.type === "money") {
          p.money += eff.value;
          addLog(`${pa.cardKind === "gold" ? "🟨" : "⬛"} <b>${p.name}</b> จั่วการ์ด ${card.id}: ${card.text}`);
        } else if (eff.type === "skip") {
          p.skip = eff.value;
          addLog(`⬛ <b>${p.name}</b> จั่วการ์ด ${card.id}: หยุดเดิน ${eff.value} ตา`);
        } else if (eff.type === "collectAll") {
          players.forEach((other, i) => {
            if (i !== pIdx && !other.bankrupt) {
              other.money -= eff.value;
              p.money += eff.value;
              checkBankruptcy(i);
            }
          });
          addLog(`🟨 <b>${p.name}</b> จั่วการ์ด ${card.id}: เก็บจากเพื่อนคนละ ${fmt(eff.value)}฿`);
        } else if (eff.type === "payAll") {
          players.forEach((other, i) => {
            if (i !== pIdx && !other.bankrupt) {
              p.money -= eff.value;
              other.money += eff.value;
            }
          });
          addLog(`⬛ <b>${p.name}</b> จั่วการ์ด ${card.id}: จ่ายให้เพื่อนคนละ ${fmt(eff.value)}฿`);
        } else if (eff.type === "goto") {
          p.pos = eff.value;
          addLog(`⬛ <b>${p.name}</b> จั่วการ์ด ${card.id}: กลับไปจุดเริ่มต้น`);
        } else if (eff.type === "move") {
          addLog(`${pa.cardKind === "gold" ? "🟨" : "⬛"} <b>${p.name}</b> จั่วการ์ด ${card.id}: ${card.text}`);
          movePlayer(pIdx, eff.value, () => handleTileLanding(pIdx));
          return;
        }
      }
      doneGuestStep();
    }
  }

  function showGuestPendingModal(pa) {
    const p = players[myOnlineIdx];
    const send = (action) => window.BoardOnline.sendToHost({ type: "ACTION", action });

    if (pa.kind === "buy_deed") {
      const d = DEED_BY_ID[pa.deedId];
      const discountBuy = Math.round(d.buy * 0.7);
      const stageQ = findStageQuestion(d.name);
      const btns = [
        {
          label: `ซื้อเต็มราคา (-${fmt(d.buy)}฿)`,
          cls: "bBtnPrimary",
          disabled: p.money < d.buy,
          onClick: () => send({ kind: "PENDING", choice: "BUY_FULL" }),
        },
      ];
      if (stageQ && p.money >= discountBuy) {
        btns.push({
          label: `📚 ตอบคำถามลด 30% (${fmt(discountBuy)}฿)`,
          cls: "bBtnSecondary",
          onClick: () => {
            openLiteratureQuizModal(stageQ, `ตอบคำถามชิงส่วนลด: ${d.name}`, "ลดราคา 30%", (isOk) => {
              send({ kind: "PENDING", choice: isOk ? "BUY_DISCOUNT_WIN" : "BUY_DISCOUNT_FAIL" });
            });
          },
        });
      }
      btns.push({ label: "ไม่ซื้อ / ผ่าน", cls: "bBtnGhost", onClick: () => send({ kind: "PENDING", choice: "PASS" }) });

      openActionModal({
        tag: `โฉนดหมายเลข ${d.id}`,
        title: `ถึง ${d.name} (ที่ดินว่าง)`,
        body: `<div class="cardVisual"><img class="realCardImg" src="${getDeedCardImg(d.id)}" alt="${d.name}" /></div><p style="text-align:center;">เงินคงเหลือ: <b>${fmt(p.money)} บาท</b></p>`,
        buttons: btns,
      });
      return;
    }

    if (pa.kind === "build_house") {
      const d = DEED_BY_ID[pa.deedId];
      const own = ownership[d.id];
      openActionModal({
        tag: "ที่ดินของคุณเอง",
        title: `สร้างบ้านที่ ${d.name}`,
        body: `<div class="cardVisual"><img class="realCardImg" src="${getDeedCardImg(d.id)}" alt="${d.name}" /></div><p style="text-align:center;">บ้านปัจจุบัน: <b>${own.houses}/4 หลัง</b> • สร้างเพิ่ม ${fmt(d.houseBuy)}฿</p>`,
        buttons: [
          {
            label: `สร้างบ้าน +1 (-${fmt(d.houseBuy)}฿)`,
            cls: "bBtnPrimary",
            disabled: p.money < d.houseBuy,
            onClick: () => send({ kind: "PENDING", choice: "BUILD" }),
          },
          { label: "ยังไม่สร้าง", cls: "bBtnGhost", onClick: () => send({ kind: "PENDING", choice: "SKIP" }) },
        ],
      });
      return;
    }

    if (pa.kind === "pay_rent") {
      const d = DEED_BY_ID[pa.deedId];
      const own = ownership[d.id];
      const owner = players[own.ownerIdx];
      const rent = d.rent[own.houses];
      const halfRent = Math.round(rent / 2);
      const stageQ = findStageQuestion(d.name);
      openActionModal({
        tag: `ที่ดินของ ${owner.name}`,
        title: `ต้องจ่ายค่าเช่า ${d.name}`,
        body: `<div class="cardVisual"><img class="realCardImg" src="${getDeedCardImg(d.id)}" alt="${d.name}" /></div><p style="text-align:center;">ค่าเช่าปกติ <b>${fmt(rent)}฿</b> • ตอบคำถามถูกลดเหลือ <b>${fmt(halfRent)}฿</b></p>`,
        buttons: [
          {
            label: `📚 ตอบคำถามลดค่าเช่า 50% (${fmt(halfRent)}฿)`,
            cls: "bBtnSecondary",
            onClick: () => {
              openLiteratureQuizModal(stageQ, `ตอบคำถามลดค่าเช่า: ${d.name}`, "ลดค่าเช่า 50%", (isOk) => {
                send({ kind: "PENDING", choice: isOk ? "HALF" : "FULL" });
              });
            },
          },
          { label: `จ่ายเต็มจำนวน (-${fmt(rent)}฿)`, cls: "bBtnWarn", onClick: () => send({ kind: "PENDING", choice: "FULL" }) },
        ],
      });
      return;
    }

    if (pa.kind === "fate_card") {
      const pool = pa.cardKind === "gold" ? GOLD_CARDS : BLACK_CARDS;
      const card = pool.find((c) => c.id === pa.cardId);
      if (!card) return;
      openActionModal({
        tag: pa.cardKind === "gold" ? "✨ การ์ดสมถวิล ยินดีชุลีกร ✨" : "⚡ การ์ดตกอับ อัปประมาณ ⚡",
        title: `${pa.cardKind === "gold" ? "การ์ดสีทอง" : "การ์ดสีดำ"} (${card.id})`,
        theme: pa.cardKind === "gold" ? "goldTheme" : "blackTheme",
        body: `
          <div class="cardVisual cardPair">
            <img class="realCardImg miniBack" src="${getFateBackImg(pa.cardKind)}" alt="ปกการ์ด" />
            <img class="realCardImg" src="${getFateCardImg(card, pa.cardKind)}" alt="${card.id}" />
          </div>
          <div style="text-align:center;"><button type="button" id="bCardSpeakBtn" class="bSpeakBtn">🔊 ฟังเสียงอ่านคำประพันธ์</button></div>
          <p style="text-align:center;"><b>ผลในเกม: ${card.text}</b></p>
        `,
        buttons: [
          {
            label: "รับผลการ์ด",
            cls: "bBtnPrimary",
            onClick: () => {
              if (window.GameSpeech) window.GameSpeech.stop();
              send({ kind: "PENDING", choice: "ACCEPT" });
            },
          },
        ],
      });
      const spBtn = document.getElementById("bCardSpeakBtn");
      if (spBtn) {
        spBtn.onclick = () => {
          if (window.GameSpeech) window.GameSpeech.speak(`${card.verse} ${card.text}`);
        };
      }
    }
  }

  function applyRemoteState(state) {
    if (!state) return;
    players = state.players || [];
    ownership = state.ownership || {};
    turnIdx = state.turnIdx || 0;
    hasRolled = !!state.hasRolled;
    busy = !!state.busy;
    gameEnded = !!state.gameEnded;
    pendingAction = state.pendingAction || null;
    roomName = state.roomName || "-";

    document.getElementById("setupModal").style.display = "none";
    document.getElementById("diceBox").textContent = state.diceText || "🎲";
    const d3 = document.getElementById("diceBox3d");
    if (d3) d3.textContent = state.diceText || "🎲";

    const logEl = document.getElementById("logBox");
    logEl.innerHTML = (state.logs || []).map((l) => `<div class="logItem">${l}</div>`).join("");

    renderBoardState();

    if (gameEnded && Array.isArray(state.winnerSummary)) {
      document.getElementById("rankingBox").innerHTML = state.winnerSummary
        .map(
          (p, i) => `
          <div class="rankItem ${i === 0 ? "first" : ""}">
            <div><b>อันดับ ${i + 1}:</b> ${p.name} (โฉนด ${p.deeds} ใบ)</div>
            <div><b>${fmt(p.netWorth)} บาท</b></div>
          </div>`,
        )
        .join("");
      document.getElementById("boardSheetStatus").textContent = "📊 เจ้าของห้องได้บันทึกผลลง Google Sheets แล้ว";
      document.getElementById("winnerModal").style.display = "flex";
      return;
    }

    if (pendingAction && pendingAction.pIdx === myOnlineIdx && pendingAction.key !== lastPendingKey) {
      lastPendingKey = pendingAction.key;
      showGuestPendingModal(pendingAction);
    }
  }

  // แท็บสลับโหมดใน Setup Modal (เครื่องเดียว / สร้างห้อง / เข้าห้อง)
  function switchSetupTab(mode) {
    document.querySelectorAll("#setupModeTabs .setupTab").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
    });
    document.getElementById("localSetupPane").style.display = mode === "local" ? "block" : "none";
    document.getElementById("hostSetupPane").style.display = mode === "host" ? "block" : "none";
    document.getElementById("joinSetupPane").style.display = mode === "join" ? "block" : "none";
  }
  document.querySelectorAll("#setupModeTabs .setupTab").forEach((btn) => {
    btn.onclick = () => switchSetupTab(btn.dataset.mode);
  });

  function renderLobbyList(elId, list) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = list
      .map(
        (p, i) => `
        <div class="lobbyPlayerItem">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="pDot" style="background:${PLAYER_COLORS[i % PLAYER_COLORS.length]};">${i + 1}</span>
            <span>${p.name}</span>
          </div>
          <span>${p.isHost ? "👑 เจ้าของห้อง" : "🟢 พร้อมเล่น"}</span>
        </div>`,
      )
      .join("");
  }

  // สร้างห้องออนไลน์ (Host)
  document.getElementById("createRoomBtn").onclick = () => {
    const hostName = document.getElementById("hostNameInput").value.trim() || "เจ้าของห้อง";
    const statusEl = document.getElementById("hostStatusMsg");
    statusEl.textContent = "⏳ กำลังสร้างห้องออนไลน์...";
    window.BoardOnline.createRoom(hostName, {
      onRoomCreated: (code, list) => {
        statusEl.textContent = "";
        document.getElementById("hostBeforeCreate").style.display = "none";
        document.getElementById("hostLobbyBox").style.display = "block";
        document.getElementById("displayRoomCode").textContent = code;
        document.getElementById("hostLobbyCount").textContent = list.length;
        renderLobbyList("hostLobbyList", list);
      },
      onLobbyUpdate: (list) => {
        document.getElementById("hostLobbyCount").textContent = list.length;
        renderLobbyList("hostLobbyList", list);
        const startBtn = document.getElementById("startOnlineBtn");
        startBtn.disabled = list.length < 2;
        startBtn.textContent =
          list.length >= 2 ? `🚀 เริ่มเกมออนไลน์ (${list.length} คน)` : "🚀 เริ่มเกมออนไลน์ (รอเพื่อนอย่างน้อย 1 คน)";
      },
      onGuestAction: (pIdx, action) => executeGuestAction(pIdx, action),
      onPeerLeave: (_peerId, leftName, idx) => {
        if (players[idx] && !gameEnded) {
          players[idx].isBot = true;
          addLog(`⚠️ <b>${leftName}</b> หลุดการเชื่อมต่อ (ระบบให้บอท AI เล่นแทนชั่วคราว)`);
          renderBoardState();
          if (idx === turnIdx && !busy) setTimeout(rollDice, 900);
        }
      },
      onError: (msg) => {
        statusEl.textContent = `❌ ${msg}`;
      },
    });
  };

  document.getElementById("copyRoomLinkBtn").onclick = () => {
    const code = window.BoardOnline.getRoomCode();
    const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        const b = document.getElementById("copyRoomLinkBtn");
        b.textContent = "✅ คัดลอกลิงก์เชิญแล้ว!";
        setTimeout(() => (b.textContent = "📋 คัดลอกลิงก์เชิญเพื่อน"), 1800);
      });
    }
  };

  document.getElementById("cancelHostBtn").onclick = () => {
    window.BoardOnline.destroy();
    document.getElementById("hostLobbyBox").style.display = "none";
    document.getElementById("hostBeforeCreate").style.display = "flex";
    document.getElementById("hostStatusMsg").textContent = "";
  };

  document.getElementById("startOnlineBtn").onclick = () => {
    const list = window.BoardOnline.getLobbyPlayers();
    if (list.length < 2) return;
    onlineRole = "host";
    myOnlineIdx = 0;
    roomName = document.getElementById("hostRoomClass").value.trim() || "-";
    if (/^\d+\/\d+$/.test(roomName)) roomName = `ม.${roomName}`;
    const minutes = Number(document.getElementById("hostTimeLimit").value);

    players = list.map((p, i) => ({
      name: p.name,
      isBot: false,
      character: (window.Board3D && window.Board3D.CHARACTER_CATALOG[i % 6].id) || "sunthorn",
      oddEvenLeft: getOddEvenUses(),
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
      money: getStartMoney(),
      pos: 0,
      skip: 0,
      bankrupt: false,
    }));
    ownership = {};
    turnIdx = 0;
    hasRolled = false;
    busy = false;
    gameEnded = false;
    pendingAction = null;
    logsHistory = [];
    winnerSummary = null;

    const badge = document.getElementById("roomBadge");
    badge.textContent = `🌐 ห้อง ${window.BoardOnline.getRoomCode()} (เจ้าของห้อง)`;
    badge.style.display = "inline-block";

    document.getElementById("setupModal").style.display = "none";
    document.getElementById("logBox").innerHTML = "";
    addLog(`🌐 เริ่มห้องออนไลน์รหัส ${window.BoardOnline.getRoomCode()} (${players.length} คน) แจกเงินคนละ 10,000฿`);
    startTimer(minutes);
    renderBoardState();
  };

  // เข้าร่วมห้องออนไลน์ (Guest)
  document.getElementById("joinRoomBtn").onclick = () => {
    const gName = document.getElementById("guestNameInput").value.trim() || "ผู้เล่นออนไลน์";
    const code = document.getElementById("joinCodeInput").value.trim();
    const statusEl = document.getElementById("guestStatusMsg");
    statusEl.textContent = "⏳ กำลังเชื่อมต่อห้องออนไลน์...";

    window.BoardOnline.joinRoom(code, gName, {
      onJoined: (joinedCode, pIdx, list) => {
        onlineRole = "guest";
        myOnlineIdx = pIdx;
        statusEl.textContent = "";
        document.getElementById("joinBeforeConnect").style.display = "none";
        document.getElementById("guestLobbyBox").style.display = "block";
        document.getElementById("guestRoomCodeLabel").textContent = joinedCode;
        renderLobbyList("guestLobbyList", list);
        const badge = document.getElementById("roomBadge");
        badge.textContent = `🌐 ห้อง ${joinedCode} (ผู้เล่น ${pIdx + 1})`;
        badge.style.display = "inline-block";
        document.getElementById("finishBoardBtn").style.display = "none";
      },
      onLobbyUpdate: (list) => {
        renderLobbyList("guestLobbyList", list);
      },
      onStateSync: (state) => applyRemoteState(state),
      onHostDisconnected: () => {
        showSimpleModal("การเชื่อมต่อหลุด", "เจ้าของห้องปิดห้องแล้ว", "<p>เจ้าของห้องได้ออกจากเกมแล้ว สามารถกดกลับหน้าหลักหรือเริ่มเกมใหม่ได้ครับ</p>");
      },
      onError: (msg) => {
        statusEl.textContent = `❌ ${msg}`;
      },
    });
  };

  document.getElementById("leaveRoomBtn").onclick = () => {
    window.BoardOnline.destroy();
    onlineRole = "local";
    myOnlineIdx = -1;
    document.getElementById("guestLobbyBox").style.display = "none";
    document.getElementById("joinBeforeConnect").style.display = "flex";
    document.getElementById("roomBadge").style.display = "none";
  };

  // หากเปิดลิงก์เชิญแบบ ?room=XXXX ให้สลับไปแท็บเข้าห้องและเติมรหัสให้อัตโนมัติ
  const urlRoom = new URLSearchParams(window.location.search).get("room");
  if (urlRoom) {
    switchSetupTab("join");
    document.getElementById("joinCodeInput").value = urlRoom.replace(/\D/g, "").slice(0, 6);
  }

  // ระบบสลับมุมมอง 2D / 3D (Three.js แท้) / Top View
  const boardAppEl = document.querySelector(".boardApp");
  const rotControls = document.getElementById("rotControls");

  function ensure3DInitialized() {
    if (!window.Board3D || !window.THREE) return;
    const container = document.getElementById("threeContainer");
    if (!container) return;
    window.Board3D.init(container, BOARD_TILES, getAnyTileImg, (tile) => {
      if (!tile) return;
      if (tile.type === "deed") inspectDeed(tile.deedId);
      else {
        const artUri = getSpecialTileImg(tile);
        showSimpleModal(
          "ข้อมูลช่องกระดาน",
          tile.name,
          `<div class="cardVisual"><img class="realSquareImg" src="${artUri}" alt="${tile.name}" /></div><p style="text-align:center;">${tile.desc}</p>`,
        );
      }
    });
    if (players.length) window.Board3D.syncPlayersAndHouses(players, ownership, DEED_BY_ID);
  }

  function setViewMode(mode) {
    const valid = ["top", "3d"].includes(mode) ? mode : "top";
    boardAppEl.dataset.view = valid;
    document.querySelectorAll(".vBtn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === valid);
    });
    rotControls.style.display = valid === "3d" ? "inline-flex" : "none";
    if (valid === "3d") {
      ensure3DInitialized();
      if (window.Board3D) window.Board3D.setActive(true);
    } else if (window.Board3D) {
      window.Board3D.setActive(false);
    }
    try {
      localStorage.setItem("nirat_board_view", valid);
    } catch (_) {}
  }

  document.querySelectorAll(".vBtn").forEach((btn) => {
    btn.onclick = () => setViewMode(btn.dataset.view);
  });

  document.getElementById("rotLeftBtn").onclick = () => {
    if (window.Board3D) window.Board3D.rotateBy(-Math.PI / 8);
  };
  document.getElementById("rotRightBtn").onclick = () => {
    if (window.Board3D) window.Board3D.rotateBy(Math.PI / 8);
  };
  document.getElementById("zoomInBtn").onclick = () => {
    if (window.Board3D) window.Board3D.zoomBy(0.86);
  };
  document.getElementById("zoomOutBtn").onclick = () => {
    if (window.Board3D) window.Board3D.zoomBy(1.16);
  };
  document.getElementById("rotResetBtn").onclick = () => {
    if (window.Board3D) window.Board3D.resetCamera();
  };

  let savedView = "top";
  try {
    savedView = localStorage.getItem("nirat_board_view") || "top";
  } catch (_) {}
  setViewMode(savedView);

  // กติกา 3 ภาษา (ไทย / English / 中文) อิงจากชุดบอร์ดเกมนวัตกรรม
  const RULES_I18N = {
    th: {
      title: "📖 กติกาบอร์ดเกมเศรษฐีนิราศภูเขาทอง",
      items: [
        "เล่นได้ 2–5 คน (เลือกเป็นคนหรือบอท AI ได้) แจกเงินเริ่มต้นคนละ <b>10,000 บาท</b>",
        "ผลัดกันทอยลูกเต๋าเดินทวนเข็มนาฬิกาตั้งแต่ <b>วัดราชบูรณะ (Start)</b> → <b>วังหลวง (1)</b> จนครบ <b>เจดีย์ภูเขาทอง (24)</b>",
        "เดินผ่านจุด Start รับเบี้ยเลี้ยงรอบละ <b>+1,000 บาท</b>",
        "ตกช่องที่ดินว่างสามารถซื้อโฉนด หรือ <b>ตอบคำถามวรรณคดีรับส่วนลด 30%</b> • ตกช่องคนอื่นสามารถ <b>ตอบคำถามลดค่าเช่า 50%</b> ได้",
        "ตกช่องสีทองจั่ว <b>การ์ดสมถวิล ยินดีชุลีกร (25 ใบ)</b> • ตกช่องสีดำจั่ว <b>การ์ดตกอับ อัปประมาณ (25 ใบ)</b>",
        "หากเงินไม่พอ สามารถแตะโฉนดด้านขวาเพื่อขายบ้าน/ขายที่ดินฉุกเฉินครึ่งราคาได้ หากหมดตัวจะถือว่า <b>ล้มละลาย</b>",
        "ผู้เล่นที่เหลือคนสุดท้าย หรือมีทรัพย์สินรวมสูงสุดเมื่อหมดเวลาเป็นผู้ชนะ และบันทึกผลลง Google Sheet อัตโนมัติ",
      ],
    },
    en: {
      title: "📖 Game Rules — Nirat Phukhao Thong Board Game",
      items: [
        "Supports 2–5 players (Human or AI Bots). Each player starts with <b>10,000 Baht</b>.",
        "Take turns rolling the dice counter-clockwise from <b>Start (Wat Ratchaburana)</b> through all 24 historical landmarks to <b>Phukhao Thong Pagoda (24)</b>.",
        "Passing Start awards a <b>+1,000 Baht</b> allowance.",
        "Land on unowned deeds to buy, or <b>answer a literature quiz for 30% OFF</b>! Land on opponent deeds to pay rent or <b>answer a quiz for 50% OFF rent</b>.",
        "Gold tiles draw a <b>Lucky Card (25 cards)</b>; Black tiles draw a <b>Trouble Card (25 cards)</b>.",
        "Sell houses or emergency-sell land at half price from the sidebar when low on cash. Running out of assets leads to bankruptcy.",
        "Last player standing or highest total net worth when time expires wins, with automatic Google Sheets logging.",
      ],
    },
    zh: {
      title: "📖 游戏规则 — 金山寺游记大富翁",
      items: [
        "支持 2–5 名玩家（真人或 AI 机器人），每位玩家初始资金为 <b>10,000 泰铢</b>。",
        "轮流掷骰子逆时针前进，从 <b>起点（拉差布拉纳寺）</b> 经过 24 处历史名胜直至 <b>金山寺佛塔 (24)</b>。",
        "每次经过起点可领取 <b>+1,000 泰铢</b> 旅费补贴。",
        "停在空地可购买地契，或 <b>回答文学问题享 7 折优惠</b>；停在他人地契可支付租金或 <b>答题享租金半价</b>。",
        "金色格抽取 <b>顺心如意幸运卡（25 张）</b>；黑色格抽取 <b>厄运考验卡（25 张）</b>。",
        "资金不足时可在侧边栏出售房屋或半价紧急出售土地，无资产清偿即破产。",
        "最后存活者或时间结束时总资产最高者获胜，成绩自动保存至 Google Sheets。",
      ],
    },
  };

  function renderRulesLang(lang) {
    const data = RULES_I18N[lang] || RULES_I18N.th;
    document.getElementById("rulesTitle").textContent = data.title;
    document.getElementById("rulesList").innerHTML = data.items.map((t) => `<li>${t}</li>`).join("");
    document.querySelectorAll("#rulesLangTabs .langTab").forEach((b) => {
      b.classList.toggle("active", b.dataset.lang === lang);
    });
  }

  document.querySelectorAll("#rulesLangTabs .langTab").forEach((btn) => {
    btn.onclick = () => renderRulesLang(btn.dataset.lang);
  });
  renderRulesLang("th");

  // ตรวจสอบเซฟค้างไว้ของบอร์ดเกม
  const savedBoard = loadBoardSave();
  if (savedBoard && Array.isArray(savedBoard.players) && savedBoard.players.length >= 2) {
    const bBanner = document.getElementById("boardResumeBanner");
    document.getElementById("boardResumeText").innerHTML =
      `💾 พบเกมที่เล่นค้างไว้ (${savedBoard.players.length} คน • ห้อง ${savedBoard.roomName || "-"})`;
    bBanner.style.display = "block";
    document.getElementById("boardResumeBtn").onclick = () => {
      players = savedBoard.players;
      ownership = savedBoard.ownership || {};
      turnIdx = savedBoard.turnIdx || 0;
      hasRolled = !!savedBoard.hasRolled;
      roomName = savedBoard.roomName || "-";
      busy = false;
      gameEnded = false;
      document.getElementById("setupModal").style.display = "none";
      document.getElementById("logBox").innerHTML = "";
      addLog("💾 กู้คืนเกมที่เล่นค้างไว้เรียบร้อย!");
      if (savedBoard.timerSeconds > 0) startTimer(Math.ceil(savedBoard.timerSeconds / 60));
      renderBoardState();
    };
    document.getElementById("boardClearSaveBtn").onclick = () => {
      clearBoardSave();
      bBanner.style.display = "none";
    };
  }

  buildBoard();
  renderPlayerSetupInputs();
})();
