// สคริปต์หน้าแรก (2-in-1 Hub): สลับ 3 ภาษา, ตารางอันดับ Leaderboard จาก Google Sheets, และสร้าง QR Code
(() => {
  const HUB_I18N = {
    th: {
      badge: "🪷 นวัตกรรมสื่อการเรียนรู้วรรณคดีไทย 2-in-1 🪷",
      title: "นิราศภูเขาทอง",
      sub: "เลือกโหมดการเรียนรู้ตามรอยเส้นทางสุนทรภู่ (วัดราชบูรณะ → เจดีย์ภูเขาทอง) รองรับทั้งคอมพิวเตอร์ แท็บเล็ต และมือถือ พร้อมบันทึกผลลง Google Sheets อัตโนมัติ",
      m1Pill: "เล่นเดี่ยว • เก็บคะแนน + เกียรติบัตร",
      m1Title: "โหมดที่ 1: เกมล่องเรือผจญภัย",
      m1Desc: "บังคับเรือล่องแม่น้ำเจ้าพระยาครบ <b>26 สถานที่</b> ตามลำดับกระดาน ตอบคำถามวรรณคดี เก็บดอกบัวแลกชีวิต และเปิดหีบ <b>การ์ดทอง / การ์ดดำ</b> ระหว่างทาง",
      m1Features: [
        "✅ 26 ด่านคำถามสุ่มตัวเลือก + 🔊 ฟังเสียงอ่านบทกลอน",
        "✅ ฉากเปลี่ยนช่วงเวลาเช้า–กลางวัน–เย็น–รุ่งเช้า + เซฟอัตโนมัติ",
        "✅ เกียรติบัตรทางการ (JPG) + บันทึกคะแนน Google Sheets",
      ],
      m1Cta: "เข้าเล่นโหมดล่องเรือ ➜",
      m2Pill: "เล่นออนไลน์สร้างห้อง 2–5 คน หรือแข่งกับบอท AI",
      m2Title: "โหมดที่ 2: บอร์ดเกมเศรษฐีนิราศภูเขาทอง",
      m2Desc: "ทอยลูกเต๋าเดินรอบกระดาน <b>32 ช่อง</b> พร้อมภาพสมจริง โฉนด <b>24 แห่ง</b> การ์ดทอง/การ์ดดำ 50 ใบ และ <b>ตอบคำถามวรรณคดีรับส่วนลดซื้อที่ดิน 30% / ลดค่าเช่า 50%</b>",
      m2Features: [
        "✅ มุมมอง Top View 3 คอลัมน์ / 3D หมุนอิสระ",
        "✅ กติกา 3 ภาษา (ไทย / EN / 中文) + เซฟเกมอัตโนมัติ",
        "✅ นายธนาคารอัตโนมัติ + บันทึกผู้ชนะลง Google Sheets",
      ],
      m2Cta: "เข้าเล่นโหมดบอร์ดเกม ➜",
      lbBtn: "🏆 ตารางอันดับ",
      qrBtn: "📱 QR Code หน้าห้อง",
    },
    en: {
      badge: "🪷 2-in-1 Thai Literature Learning Innovation 🪷",
      title: "Nirat Phukhao Thong",
      sub: "Follow Sunthorn Phu's historic river journey (Wat Ratchaburana → Phukhao Thong Pagoda) on Desktop, Tablet, or Mobile with automatic Google Sheets score logging.",
      m1Pill: "Solo Adventure • Score + Certificate",
      m1Title: "Mode 1: River Boat Adventure",
      m1Desc: "Sail along the Chao Phraya River across <b>26 landmarks</b>, answer Thai literature quizzes, collect lotuses, and open <b>Gold & Black fate chests</b>.",
      m1Features: [
        "✅ 26 randomized quiz stages + 🔊 Thai poem voice reader",
        "✅ Dynamic morning-to-dawn sky cycle + Auto-Save",
        "✅ Official JPG Certificate + Google Sheets Sync",
      ],
      m1Cta: "Play Boat Adventure ➜",
      m2Pill: "2–5 Players or vs AI Bots",
      m2Title: "Mode 2: Monopoly Literature Board Game",
      m2Desc: "Roll dice around a <b>32-tile illustrated board</b> with <b>24 real land deeds</b>, 50 fate cards, and <b>literature quiz discounts (30% off land / 50% off rent)</b>.",
      m2Features: [
        "✅ Switchable 3-Column Top View / Free-Orbit 3D",
        "✅ Trilingual rules (TH / EN / 中文) + Auto-Save",
        "✅ Automated Banker + Google Sheets Leaderboard",
      ],
      m2Cta: "Play Board Game ➜",
      lbBtn: "🏆 Leaderboard",
      qrBtn: "📱 Classroom QR",
    },
    zh: {
      badge: "🪷 泰国文学二合一互动学习创新 🪷",
      title: "金山寺游记 (Nirat Phukhao Thong)",
      sub: "追随顺通普大师的湄南河诗意之旅（拉差布拉纳寺 → 金山寺佛塔），支持电脑、平板与手机，成绩自动同步至 Google Sheets。",
      m1Pill: "单人冒险 • 积分 + 荣誉证书",
      m1Title: "模式一：泛舟冒险闯关",
      m1Desc: "驾驶小船沿湄南河畅游 <b>26 处历史地标</b>，回答文学问题、收集莲花换生命，并开启沿途 <b>金色/黑色命运宝箱</b>。",
      m1Features: [
        "✅ 26 关随机选项问答 + 🔊 泰语诗句语音朗读",
        "✅ 晨昼暮黎明动态天空 + 自动存档续玩",
        "✅ 官方 JPG 电子证书 + Google Sheets 自动记录",
      ],
      m1Cta: "进入泛舟冒险 ➜",
      m2Pill: "2–5 人同玩或对战 AI 机器人",
      m2Title: "模式二：金山寺游记大富翁",
      m2Desc: "掷骰子畅游 <b>32 格精美实景棋盘</b>，含 <b>24 张真实地契</b>、50 张命运卡，以及 <b>文学答题享购地 7 折 / 租金半价</b>。",
      m2Features: [
        "✅ 支持三栏俯视图 / 自由旋转 3D 切换",
        "✅ 三语规则（泰 / 英 / 中）+ 自动存档",
        "✅ 自动银行结算 + Google Sheets 冠军记录",
      ],
      m2Cta: "进入大富翁棋盘 ➜",
      lbBtn: "🏆 排行榜",
      qrBtn: "📱 课堂二维码",
    },
  };

  function applyHubLang(lang) {
    const t = HUB_I18N[lang] || HUB_I18N.th;
    const badgeEl = document.getElementById("hubBadge");
    if (badgeEl) badgeEl.textContent = t.badge;
    document.getElementById("hubTitle").textContent = t.title;
    document.getElementById("hubSubtitle").textContent = t.sub;
    document.getElementById("m1Pill").textContent = t.m1Pill;
    document.getElementById("m1Title").textContent = t.m1Title;
    document.getElementById("m1Desc").innerHTML = t.m1Desc;
    document.getElementById("m1Features").innerHTML = t.m1Features.map((x) => `<li>${x}</li>`).join("");
    document.getElementById("m1Cta").textContent = t.m1Cta;
    document.getElementById("m2Pill").textContent = t.m2Pill;
    document.getElementById("m2Title").textContent = t.m2Title;
    document.getElementById("m2Desc").innerHTML = t.m2Desc;
    document.getElementById("m2Features").innerHTML = t.m2Features.map((x) => `<li>${x}</li>`).join("");
    document.getElementById("m2Cta").textContent = t.m2Cta;
    document.getElementById("openLeaderboardBtn").textContent = t.lbBtn;
    document.getElementById("openQrBtn").textContent = t.qrBtn;

    document.querySelectorAll(".hubLangBtn").forEach((b) => {
      b.classList.toggle("active", b.dataset.lang === lang);
    });
    try {
      localStorage.setItem("nirat_hub_lang", lang);
    } catch (_) {}
  }

  document.querySelectorAll(".hubLangBtn").forEach((btn) => {
    btn.onclick = () => applyHubLang(btn.dataset.lang);
  });

  let savedLang = "th";
  try {
    savedLang = localStorage.getItem("nirat_hub_lang") || "th";
  } catch (_) {}
  applyHubLang(savedLang);

  // ===== Leaderboard Modal =====
  const lbModal = document.getElementById("leaderboardModal");
  const lbBody = document.getElementById("lbBody");
  const lbModeFilter = document.getElementById("lbModeFilter");
  const lbRoomFilter = document.getElementById("lbRoomFilter");
  let cachedRows = [];

  // รายชื่อห้องเรียนมาตรฐาน ม.1/1 - ม.1/12 (รวมกับห้องอื่นๆ ที่มีจริงใน Google Sheets อัตโนมัติ)
  const DEFAULT_ROOMS = Array.from({ length: 12 }, (_, i) => `ม.1/${i + 1}`);

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanRoomText(val) {
    const s = String(val || "").trim();
    if (!s || s === "-") return "-";
    // แก้กรณี Google Sheets แปลง "1/1" เป็น Date เช่น "Thu Jan 01 2026 07:00:00 GMT+0700"
    if (/GMT[+-]\d{4}/i.test(s)) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) {
        return `ม.${d.getMonth() + 1}/${d.getDate()}`;
      }
    }
    return s;
  }

  function renderLeaderboardRows() {
    const mode = lbModeFilter.value;
    const room = lbRoomFilter.value;
    const filtered = cachedRows
      .filter((r) => (mode === "all" || r.mode === mode) && (room === "all" || r.room === room))
      .slice(0, 15);

    if (!filtered.length) {
      lbBody.innerHTML = `<div style="text-align:center;padding:18px;color:#7c5634;">ยังไม่มีข้อมูลคะแนนในห้อง/โหมดที่เลือก</div>`;
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    const fmtSec = (sec) => {
      const s = Math.max(0, Math.floor(Number(sec || 0)));
      if (!s) return "";
      return `⏱️ ${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    };
    const rowsHtml = filtered
      .map((r, i) => {
        const cleanName = r.name.replace(/^\[บอร์ดเกม\]\s*/, "");
        const modeTag = r.mode === "board" ? "🎲 บอร์ดเกม" : "🚣 ล่องเรือ";
        const timeTag = r.mode === "boat" && r.elapsedSec > 0 ? ` • ${fmtSec(r.elapsedSec)}` : "";
        const scoreStr =
          r.mode === "board"
            ? `${Number(r.score || 0).toLocaleString("th-TH")} ฿`
            : `${r.score}/${r.maxScore} (${r.pct}%)`;
        return `
          <tr class="${i === 0 ? "top1" : ""}">
            <td><b>${medals[i] || `#${i + 1}`}</b></td>
            <td>
              <div class="lbNameCell">${escapeHtml(cleanName)}</div>
              <div class="lbSubTag">${modeTag} • ${escapeHtml(r.assessment || "-")}${timeTag}</div>
            </td>
            <td><span class="lbRoomBadge">${escapeHtml(r.room || "-")}</span></td>
            <td>${escapeHtml(r.no || "-")}</td>
            <td class="lbScore">${scoreStr}</td>
          </tr>
        `;
      })
      .join("");

    lbBody.innerHTML = `
      <table class="lbTable">
        <thead>
          <tr>
            <th>อันดับ</th>
            <th>ชื่อ-นามสกุล</th>
            <th>ห้องเรียน</th>
            <th>เลขที่</th>
            <th>คะแนน</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  async function loadLeaderboard() {
    lbBody.innerHTML = `<div style="text-align:center;padding:18px;">⏳ กำลังดึงคะแนนจาก Google Sheets...</div>`;
    const res = await window.GameSheets.fetchLeaderboard();
    if (!res.ok) {
      if (res.reason === "need_redeploy") {
        lbBody.innerHTML = `<div style="padding:14px;background:#fff3cd;border-radius:12px;font-size:13.5px;line-height:1.6;">
          ℹ️ <b>กรุณาอัปเดต Apps Script 1 ครั้งเพื่อเปิดใช้ Leaderboard:</b><br>
          นำโค้ดล่าสุดจากไฟล์ <code>gas/Code.gs</code> ไปวางใน Apps Script แล้วกด <b>Deploy → Manage deployments → แก้ไข (New version)</b> ครับ
        </div>`;
      } else {
        lbBody.innerHTML = `<div style="padding:14px;background:#fde4e1;border-radius:12px;">❌ โหลดข้อมูลไม่สำเร็จ กรุณาลองกดรีเฟรชอีกครั้ง</div>`;
      }
      return;
    }

    cachedRows = res.rows.map((r) => ({ ...r, room: cleanRoomText(r.room) }));
    const sheetRooms = cachedRows.map((r) => String(r.room || "").trim()).filter((x) => x && x !== "-");
    const extraRooms = [...new Set(sheetRooms.filter((r) => !DEFAULT_ROOMS.includes(r)))].sort();
    const allRooms = [...DEFAULT_ROOMS, ...extraRooms];

    const curRoom = lbRoomFilter.value;
    lbRoomFilter.innerHTML =
      `<option value="all">ทุกห้องเรียน (แสดงทั้งหมด)</option>` +
      allRooms.map((rm) => `<option value="${escapeHtml(rm)}">${escapeHtml(rm)}</option>`).join("");
    lbRoomFilter.value = allRooms.includes(curRoom) ? curRoom : "all";

    renderLeaderboardRows();
  }

  document.getElementById("openLeaderboardBtn").onclick = () => {
    lbModal.style.display = "flex";
    loadLeaderboard();
  };
  document.getElementById("closeLeaderboardBtn").onclick = () => {
    lbModal.style.display = "none";
  };
  document.getElementById("refreshLbBtn").onclick = loadLeaderboard;
  lbModeFilter.onchange = renderLeaderboardRows;
  lbRoomFilter.onchange = renderLeaderboardRows;
  lbModal.addEventListener("click", (e) => {
    if (e.target === lbModal) lbModal.style.display = "none";
  });

  // ===== QR Code Projector Modal =====
  const qrModal = document.getElementById("qrModal");
  document.getElementById("openQrBtn").onclick = () => {
    const shareUrl = window.location.origin + window.location.pathname;
    document.getElementById("qrUrlText").textContent = shareUrl;
    document.getElementById("qrImg").src =
      `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=8&data=${encodeURIComponent(shareUrl)}`;
    qrModal.style.display = "flex";
  };
  document.getElementById("closeQrBtn").onclick = () => {
    qrModal.style.display = "none";
  };
  qrModal.addEventListener("click", (e) => {
    if (e.target === qrModal) qrModal.style.display = "none";
  });
  document.getElementById("copyUrlBtn").onclick = () => {
    const url = document.getElementById("qrUrlText").textContent;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        const b = document.getElementById("copyUrlBtn");
        b.textContent = "✅ คัดลอกลิงก์เรียบร้อย!";
        setTimeout(() => (b.textContent = "📋 คัดลอกลิงก์เกม"), 1800);
      });
    }
  };
})();
