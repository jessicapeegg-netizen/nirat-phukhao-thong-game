// ระบบหลังบ้านครู: อ่าน/บันทึกการตั้งค่าเกมทั้ง 2 โหมดลง Google Sheets (แท็บ "ตั้งค่าเกม") + แคชในเครื่อง
(() => {
  const CACHE_KEY = "nirat_remote_settings_v1";
  let enteredPin = "";

  const FIELDS = [
    "SCHOOL_NAME",
    "TEACHER_NAME",
    "TEACHER_TITLE",
    "SHOW_CERT_DATE",
    "INITIAL_LIFE",
    "SCORE_PER_STAGE",
    "LOTUS_FOR_EXTRA_LIFE",
    "ALLOW_GAME_OVER_ON_WRONG_ANSWER",
    "BOAT_EXAM_MODE",
    "BOAT_EXAM_TIME_MIN",
    "BOAT_ENABLE_COMBO",
    "BOAT_ENABLE_BOSS",
    "BOARD_QUIZ_MODE",
    "BOARD_QUIZ_BONUS",
    "BOARD_QUIZ_BUY_DISCOUNT",
    "BOARD_QUIZ_RENT_DISCOUNT",
    "BOARD_START_MONEY",
    "BOARD_PASS_START",
    "BOARD_ODD_EVEN_USES",
  ];

  function populateForm(cfg) {
    FIELDS.forEach((key) => {
      const el = document.getElementById(`cfg_${key}`);
      if (!el) return;
      if (el.type === "checkbox") el.checked = !!cfg[key];
      else el.value = cfg[key] ?? "";
    });
  }

  function readFormValues() {
    const out = {};
    FIELDS.forEach((key) => {
      const el = document.getElementById(`cfg_${key}`);
      if (!el) return;
      if (el.type === "checkbox") out[key] = !!el.checked;
      else if (el.type === "number") out[key] = Number(el.value || 0);
      else out[key] = String(el.value || "").trim();
    });
    return out;
  }

  async function initLoad() {
    const badge = document.getElementById("syncBadge");
    if (window.loadRemoteGameConfig) {
      await window.loadRemoteGameConfig();
    }
    populateForm(window.GAME_CONFIG);
    badge.textContent = "✅ โหลดค่าตั้งค่าล่าสุดแล้ว";
  }

  // ปลดล็อกด้วย PIN (ตรวจสอบจริงอีกครั้งที่ Apps Script ตอนบันทึก)
  document.getElementById("pinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = document.getElementById("pinInput").value.trim();
    const msg = document.getElementById("pinMsg");
    if (val.length < 4) {
      msg.textContent = "❌ กรุณากรอกรหัส PIN อย่างน้อย 4 หลัก";
      msg.className = "aMsg err";
      return;
    }
    enteredPin = val;
    document.getElementById("pinGate").style.display = "none";
    document.getElementById("adminPanel").style.display = "block";
    loadAnalytics();
  });

  async function loadAnalytics() {
    const chartEl = document.getElementById("analyticsChart");
    const sumEl = document.getElementById("analyticsSummary");
    if (!chartEl) return;
    const url = (window.GAME_CONFIG.GOOGLE_SCRIPT_URL || "").trim();
    if (!url) {
      chartEl.textContent = "ยังไม่ได้ตั้งค่าลิงก์ Google Sheets";
      return;
    }
    chartEl.textContent = "⏳ กำลังดึงสถิติจุดอ่อนรายด่านจาก Google Sheets...";
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}action=analytics&t=${Date.now()}`, { redirect: "follow" });
      const data = await res.json();
      if (!data.ok || !data.stageWrongCounts) {
        chartEl.innerHTML =
          "⚠️ กรุณาอัปเดตโค้ด <code>gas/Code.gs</code> ล่าสุดแล้วกด Deploy (New version) ใน Apps Script เพื่อเปิดใช้งานกราฟวิเคราะห์จุดอ่อนรายด่าน";
        return;
      }
      const counts = data.stageWrongCounts || {};
      const stages = window.GAME_STAGES || [];
      const rows = stages
        .map((s) => ({ id: s.id, name: s.name, wrong: Number(counts[String(s.id)] || 0) }))
        .filter((x) => x.wrong > 0)
        .sort((a, b) => b.wrong - a.wrong);

      if (sumEl) {
        sumEl.textContent = `วิเคราะห์จากการเล่นโหมดล่องเรือทั้งหมด ${data.totalRuns || 0} ครั้ง • พบ ${rows.length} ด่านที่มีนักเรียนตอบผิด`;
      }
      if (!rows.length) {
        chartEl.innerHTML = `<div class="analyticsEmpty">🎉 ยังไม่มีข้อมูลด่านที่ตอบผิด (หรือยังไม่มีนักเรียนส่งผลในเวอร์ชันใหม่)</div>`;
        return;
      }
      const maxWrong = Math.max(1, rows[0].wrong);
      chartEl.innerHTML = rows
        .slice(0, 12)
        .map((r) => {
          const wPct = Math.max(8, Math.round((r.wrong / maxWrong) * 100));
          return `
            <div class="barRow">
              <div class="barLabel"><b>ด่าน ${r.id}</b> ${r.name}</div>
              <div class="barTrack"><div class="barFill" style="width:${wPct}%"></div></div>
              <div class="barVal">ผิด ${r.wrong} ครั้ง</div>
            </div>
          `;
        })
        .join("");
    } catch (err) {
      chartEl.textContent = `❌ โหลดสถิติไม่สำเร็จ (${err.message})`;
    }
  }

  const refreshBtn = document.getElementById("refreshAnalyticsBtn");
  if (refreshBtn) refreshBtn.onclick = loadAnalytics;

  document.getElementById("resetDefaultBtn").onclick = () => {
    populateForm({
      SCHOOL_NAME: "กลุ่มสาระการเรียนรู้ภาษาไทย",
      TEACHER_NAME: "ครูผู้สอนวิชาภาษาไทย",
      TEACHER_TITLE: "ผู้รับรองผลการเรียนรู้",
      SHOW_CERT_DATE: true,
      INITIAL_LIFE: 5,
      SCORE_PER_STAGE: 20,
      LOTUS_FOR_EXTRA_LIFE: 10,
      ALLOW_GAME_OVER_ON_WRONG_ANSWER: false,
      BOAT_EXAM_MODE: false,
      BOAT_EXAM_TIME_MIN: 15,
      BOAT_ENABLE_COMBO: true,
      BOAT_ENABLE_BOSS: true,
      BOARD_QUIZ_MODE: "hybrid",
      BOARD_QUIZ_BONUS: 500,
      BOARD_QUIZ_BUY_DISCOUNT: 30,
      BOARD_QUIZ_RENT_DISCOUNT: 50,
      BOARD_START_MONEY: 10000,
      BOARD_PASS_START: 1000,
      BOARD_ODD_EVEN_USES: 3,
    });
    const msg = document.getElementById("saveMsg");
    msg.textContent = "↺ คืนค่าเริ่มต้นในฟอร์มแล้ว (กดปุ่มบันทึกเพื่อยืนยัน)";
    msg.className = "aMsg";
  };

  document.getElementById("settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("saveSettingsBtn");
    const msg = document.getElementById("saveMsg");
    const settings = readFormValues();
    const newPin = document.getElementById("cfg_NEW_PIN").value.trim();

    // บันทึกแคชในเครื่องทันที
    Object.assign(window.GAME_CONFIG, settings);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
    } catch (_) {}

    const url = (window.GAME_CONFIG.GOOGLE_SCRIPT_URL || "").trim();
    if (!url) {
      msg.textContent = "✅ บันทึกลงเครื่องนี้แล้ว (ยังไม่ได้ใส่ GOOGLE_SCRIPT_URL)";
      msg.className = "aMsg ok";
      return;
    }

    btn.disabled = true;
    msg.textContent = "⏳ กำลังบันทึกการตั้งค่าลง Google Sheets...";
    msg.className = "aMsg";

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "save_settings",
          pin: enteredPin,
          newPin,
          settings,
        }),
        redirect: "follow",
      });
      const data = await res.json();
      if (!data.ok) {
        if (String(data.error || "").includes("PIN")) {
          msg.textContent = "❌ รหัส PIN ไม่ถูกต้อง (รีเฟรชหน้าเพื่อกรอก PIN ใหม่)";
        } else {
          msg.textContent = `❌ บันทึกลง Sheet ไม่สำเร็จ: ${data.error || "กรุณาอัปเดต Apps Script (gas/Code.gs)"}`;
        }
        msg.className = "aMsg err";
      } else if (data.row && !data.savedKeys) {
        msg.textContent =
          "⚠️ บันทึกในเครื่องนี้แล้ว แต่ Apps Script ยังเป็นเวอร์ชันเก่า กรุณาวางโค้ดใหม่จาก gas/Code.gs แล้ว Deploy (New version)";
        msg.className = "aMsg err";
      } else {
        if (newPin.length >= 4) {
          enteredPin = newPin;
          document.getElementById("cfg_NEW_PIN").value = "";
        }
        msg.textContent = "✅ บันทึกการตั้งค่าลง Google Sheets เรียบร้อย! นักเรียนทุกเครื่องจะได้รับค่าใหม่ทันที";
        msg.className = "aMsg ok";
      }
    } catch (err) {
      msg.textContent = `⚠️ บันทึกในเครื่องนี้แล้ว แต่เชื่อมต่อ Sheet ไม่ได้ (${err.message})`;
      msg.className = "aMsg err";
    } finally {
      btn.disabled = false;
    }
  });

  initLoad();
})();
