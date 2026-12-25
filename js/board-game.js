// เอ็นจินโหมดบอร์ดเกมเศรษฐีนิราศภูเขาทอง (ใช้ข้อมูลโฉนด 24 แห่ง + การ์ดทอง 25 ใบ + การ์ดดำ 25 ใบ)
(() => {
  const { DEED_BY_ID, BOARD_TILES, GOLD_CARDS, BLACK_CARDS } = window.BOARD_DATA;
  const PLAYER_COLORS = ["#d94e2a", "#2980b9", "#27ae60", "#8e44ad", "#d4ac0d"];
  const START_MONEY = 10000;
  const PASS_START_BONUS = 1000;

  let players = [];
  let ownership = {}; // deedId -> { ownerIdx, houses: 0..4 }
  let turnIdx = 0;
  let hasRolled = false;
  let busy = false;
  let gameEnded = false;
  let roomName = "ม.1/1";
  let timerSeconds = 0;
  let timerInterval = null;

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

  function showSimpleModal(tag, title, htmlBody, theme = "") {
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
        if (cfg.onClick) cfg.onClick();
      };
      btnWrap.appendChild(b);
    });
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
        tok.className = "token";
        tok.style.background = p.color;
        tok.textContent = idx + 1;
        tok.title = p.name;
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

    // อัปเดตโฉนดของตาปัจจุบัน (สำหรับกดขายฉุกเฉินครึ่งราคา)
    const ownedBox = document.getElementById("ownedDeedsList");
    ownedBox.innerHTML = "";
    if (cur && !cur.bankrupt) {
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
            if (cur.isBot || busy || gameEnded) return;
            openEmergencySellModal(d.id);
          };
          ownedBox.appendChild(btn);
        });
      }
    }

    if (cur && !gameEnded) {
      document.getElementById("turnBanner").textContent = `ตาของ: ${cur.name}${cur.isBot ? " (บอท)" : ""}`;
      document.getElementById("rollBtn").disabled = busy || hasRolled || cur.isBot;
      document.getElementById("endTurnBtn").style.display = hasRolled && !busy && !cur.isBot ? "inline-flex" : "none";
    }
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
        p.money += PASS_START_BONUS;
        addLog(`🚩 <b>${p.name}</b> ผ่านจุด Start รับเบี้ยเลี้ยง +${fmt(PASS_START_BONUS)} บาท!`);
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
      busy = false;
      checkBankruptcy(pIdx);
      renderBoardState();
      if (!gameEnded && p.isBot) {
        setTimeout(nextTurn, 750);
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

      // 1) ที่ดินว่าง -> ซื้อได้
      if (!own) {
        if (p.isBot) {
          if (p.money >= d.buy + 1200) {
            p.money -= d.buy;
            ownership[d.id] = { ownerIdx: pIdx, houses: 0 };
            addLog(`📜 <b>${p.name}</b> ซื้อโฉนด ${d.name} (${fmt(d.buy)}฿)`);
            window.GameAudio.playFx("ok");
          } else {
            addLog(`➡️ <b>${p.name}</b> ผ่านโฉนด ${d.name}`);
          }
          finishLanding();
          return;
        }

        const buyArt = getDeedCardImg(d.id);
        openActionModal({
          tag: `โฉนดหมายเลข ${d.id}`,
          title: `ถึง ${d.name} (ที่ดินว่าง)`,
          body: `
            <div class="cardVisual"><img class="realCardImg" src="${buyArt}" alt="โฉนด ${d.name}" /></div>
            <p style="text-align:center;margin:8px 0 0;">คุณต้องการซื้อโฉนดนี้หรือไม่? (เงินคงเหลือ: <b>${fmt(p.money)} บาท</b>)</p>
          `,
          buttons: [
            {
              label: `ซื้อที่ดิน (-${fmt(d.buy)}฿)`,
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
        return;
      }

      // 2) ที่ดินของตัวเอง -> สร้างบ้านเพิ่ม (สูงสุด 4 หลัง)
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
        const buildArt = getDeedCardImg(d.id);
        openActionModal({
          tag: "ที่ดินของคุณเอง",
          title: `สร้างบ้านที่ ${d.name}`,
          body: `<div class="cardVisual"><img class="realCardImg" src="${buildArt}" alt="โฉนด ${d.name}" /></div><p style="text-align:center;">บ้านปัจจุบัน: <b>${own.houses} / 4 หลัง</b><br>สร้างเพิ่ม 1 หลังใช้เงิน <b>${fmt(d.houseBuy)} บาท</b> → ค่าเช่าจะเพิ่มเป็น <b>${fmt(d.rent[own.houses + 1])} บาท</b></p>`,
          buttons: [
            {
              label: `สร้างบ้าน +1 (-${fmt(d.houseBuy)}฿)`,
              cls: "bBtnPrimary",
              disabled: p.money < d.houseBuy,
              onClick: () => {
                p.money -= d.houseBuy;
                own.houses++;
                addLog(`🏠 <b>${p.name}</b> สร้างบ้านหลังที่ ${own.houses} ที่ ${d.name}`);
                window.GameAudio.playFx("ok");
                finishLanding();
              },
            },
            { label: "ยังไม่สร้าง", cls: "bBtnGhost", onClick: finishLanding },
          ],
        });
        return;
      }

      // 3) ที่ดินของคนอื่น -> จ่ายค่าเช่าอัตโนมัติ
      const owner = players[own.ownerIdx];
      const rent = d.rent[own.houses];
      p.money -= rent;
      if (!owner.bankrupt) owner.money += rent;
      addLog(`💸 <b>${p.name}</b> จ่ายค่าเช่า ${d.name} ให้ <b>${owner.name}</b> จำนวน ${fmt(rent)} บาท`);
      window.GameAudio.playFx("bad");
      finishLanding();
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
        <p style="text-align:center;margin:6px 0 0;"><b>ผลในเกม: ${card.text}</b></p>
      `,
      buttons: [{ label: "รับผลการ์ด", cls: "bBtnPrimary", onClick: applyEffect }],
    });
  }

  function rollDice() {
    if (busy || hasRolled || gameEnded) return;
    const p = players[turnIdx];
    busy = true;
    hasRolled = true;
    renderBoardState();

    const diceBox = document.getElementById("diceBox");
    diceBox.classList.add("rolling");
    window.GameAudio.playFx("open");

    let ticks = 0;
    const anim = setInterval(() => {
      diceBox.textContent = Math.floor(Math.random() * 6) + 1;
      ticks++;
      if (ticks >= 8) {
        clearInterval(anim);
        diceBox.classList.remove("rolling");
        const rolled = Math.floor(Math.random() * 6) + 1;
        diceBox.textContent = rolled;
        addLog(`🎲 <b>${p.name}</b> ทอยได้ <b>${rolled}</b> แต้ม`);
        movePlayer(turnIdx, rolled, () => handleTileLanding(turnIdx));
      }
    }, 70);
  }

  function nextTurn() {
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
    if (cur.isBot) {
      setTimeout(rollDice, 700);
    }
  }

  function finishGame(reason = "manual") {
    if (gameEnded) return;
    gameEnded = true;
    if (timerInterval) clearInterval(timerInterval);
    window.GameAudio.playFx("win");

    const ranked = players
      .map((p, idx) => ({ ...p, netWorth: getNetWorth(idx), deeds: Object.values(ownership).filter((o) => o.ownerIdx === idx).length }))
      .sort((a, b) => b.netWorth - a.netWorth);

    const box = document.getElementById("rankingBox");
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

  // สร้างฟอร์มชื่อผู้เล่นตามจำนวนที่เลือก
  function renderPlayerSetupInputs() {
    const count = Number(document.getElementById("playerCount").value);
    const wrap = document.getElementById("playerSetupRows");
    wrap.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const row = document.createElement("div");
      row.className = "playerSetupRow";
      row.innerHTML = `
        <div class="pDot" style="background:${PLAYER_COLORS[i]};">${i + 1}</div>
        <input type="text" id="pName-${i}" value="ผู้เล่น ${i + 1}" placeholder="ชื่อผู้เล่น ${i + 1}" />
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
    const minutes = Number(document.getElementById("timeLimit").value);

    players = [];
    for (let i = 0; i < count; i++) {
      const name = document.getElementById(`pName-${i}`).value.trim() || `ผู้เล่น ${i + 1}`;
      const isBot = document.getElementById(`pType-${i}`).value === "bot";
      players.push({ name, isBot, color: PLAYER_COLORS[i], money: START_MONEY, pos: 0, skip: 0, bankrupt: false });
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

  document.getElementById("rollBtn").onclick = rollDice;
  document.getElementById("endTurnBtn").onclick = nextTurn;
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
  document.getElementById("playAgainBoardBtn").onclick = () => window.location.reload();

  // ระบบสลับมุมมอง 2D / 3D / Top View + หมุน/ปรับมุมก้มเงย/ซูม/ลากอิสระในโหมด 3D
  const boardAppEl = document.querySelector(".boardApp");
  const boardWrapEl = document.getElementById("boardWrap");
  const boardGridEl = document.getElementById("boardGrid");
  const rotControls = document.getElementById("rotControls");
  let boardAngle = -6;
  let boardTilt = 34;
  let boardZoom = 0.92;

  function applyBoard3D() {
    boardTilt = Math.max(8, Math.min(64, boardTilt));
    boardZoom = Math.max(0.7, Math.min(1.18, boardZoom));
    boardGridEl.style.setProperty("--board-rot", `${boardAngle}deg`);
    boardGridEl.style.setProperty("--board-tilt", `${boardTilt}deg`);
    boardGridEl.style.setProperty("--board-zoom", `${boardZoom.toFixed(2)}`);
  }

  function setViewMode(mode) {
    const valid = ["2d", "3d", "top"].includes(mode) ? mode : "2d";
    boardAppEl.dataset.view = valid;
    document.querySelectorAll(".vBtn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === valid);
    });
    rotControls.style.display = valid === "3d" ? "inline-flex" : "none";
    if (valid === "3d") applyBoard3D();
    try {
      localStorage.setItem("nirat_board_view", valid);
    } catch (_) {}
  }

  document.querySelectorAll(".vBtn").forEach((btn) => {
    btn.onclick = () => setViewMode(btn.dataset.view);
  });

  document.getElementById("rotLeftBtn").onclick = () => {
    boardAngle -= 15;
    applyBoard3D();
  };
  document.getElementById("rotRightBtn").onclick = () => {
    boardAngle += 15;
    applyBoard3D();
  };
  document.getElementById("tiltUpBtn").onclick = () => {
    boardTilt -= 8;
    applyBoard3D();
  };
  document.getElementById("tiltDownBtn").onclick = () => {
    boardTilt += 8;
    applyBoard3D();
  };
  document.getElementById("zoomInBtn").onclick = () => {
    boardZoom += 0.08;
    applyBoard3D();
  };
  document.getElementById("zoomOutBtn").onclick = () => {
    boardZoom -= 0.08;
    applyBoard3D();
  };
  document.getElementById("rotResetBtn").onclick = () => {
    boardAngle = -6;
    boardTilt = 34;
    boardZoom = 0.92;
    applyBoard3D();
  };

  // ลากเมาส์หรือนิ้วบนกระดานในโหมด 3D เพื่อหมุนและปรับมุมก้ม-เงยได้อิสระ
  let isDragging3D = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;

  boardWrapEl.addEventListener("pointerdown", (e) => {
    if (boardAppEl.dataset.view !== "3d") return;
    if (e.target.closest("button")) return;
    isDragging3D = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    boardWrapEl.classList.add("dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging3D) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
    boardAngle += dx * 0.35;
    boardTilt -= dy * 0.25;
    lastX = e.clientX;
    lastY = e.clientY;
    applyBoard3D();
  });

  const stopDrag3D = () => {
    if (!isDragging3D) return;
    isDragging3D = false;
    boardWrapEl.classList.remove("dragging");
    if (dragMoved) {
      setTimeout(() => {
        dragMoved = false;
      }, 60);
    }
  };
  window.addEventListener("pointerup", stopDrag3D);
  window.addEventListener("pointercancel", stopDrag3D);

  // ป้องกันการลั่นคลิกเปิดโฉนดตอนกำลังลากหมุนกระดาน 3D
  boardGridEl.addEventListener(
    "click",
    (e) => {
      if (dragMoved) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );

  let savedView = "2d";
  try {
    savedView = localStorage.getItem("nirat_board_view") || "2d";
  } catch (_) {}
  setViewMode(savedView);

  buildBoard();
  renderPlayerSetupInputs();
})();
