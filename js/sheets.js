// ระบบส่งข้อมูลคะแนนไปยัง Google Sheets ผ่าน Google Apps Script Web App
// ใช้ Content-Type: text/plain เพื่อหลีกเลี่ยง CORS Preflight เมื่อโฮสต์บน GitHub Pages
window.GameSheets = (() => {
  let lastPayload = null;
  let lastSubmitted = false;

  async function submitResult(payload, onStatus) {
    lastPayload = payload;
    lastSubmitted = false;
    const url = (window.GAME_CONFIG && window.GAME_CONFIG.GOOGLE_SCRIPT_URL || "").trim();

    if (!url) {
      if (onStatus) {
        onStatus("unconfigured", "⚠️ ยังไม่ได้ตั้งค่าลิงก์ Google Sheet (ใส่ GOOGLE_SCRIPT_URL ใน js/config.js)");
      }
      return { ok: false, reason: "unconfigured" };
    }

    if (onStatus) {
      onStatus("saving", "⏳ กำลังบันทึกคะแนนลง Google Sheet...");
    }

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
        redirect: "follow",
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      let data = {};
      try {
        data = await res.json();
      } catch (_) {
        // กรณี Apps Script ส่งกลับเป็นข้อความธรรมดาแต่ HTTP 200
        data = { ok: true };
      }

      if (data.ok === false) {
        throw new Error(data.error || "Apps Script returned ok=false");
      }

      lastSubmitted = true;
      if (onStatus) {
        onStatus("saved", "✅ บันทึกคะแนนลง Google Sheet เรียบร้อยแล้ว");
      }
      return { ok: true, data };
    } catch (err) {
      if (onStatus) {
        onStatus("error", `❌ บันทึกคะแนนไม่สำเร็จ (${err.message || "เครือข่ายขัดข้อง"}) กดปุ่มลองใหม่ได้`);
      }
      return { ok: false, error: err };
    }
  }

  async function retryLast(onStatus) {
    if (!lastPayload || lastSubmitted) return { ok: lastSubmitted };
    return submitResult(lastPayload, onStatus);
  }

  async function fetchLeaderboard() {
    const url = (window.GAME_CONFIG && window.GAME_CONFIG.GOOGLE_SCRIPT_URL || "").trim();
    if (!url) return { ok: false, reason: "unconfigured", rows: [] };
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}action=leaderboard&t=${Date.now()}`, {
        method: "GET",
        redirect: "follow",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.rows || !Array.isArray(data.rows)) {
        return { ok: false, reason: "need_redeploy", rows: [] };
      }
      return { ok: true, rows: data.rows };
    } catch (err) {
      return { ok: false, reason: "error", error: err, rows: [] };
    }
  }

  return {
    submitResult,
    retryLast,
    fetchLeaderboard,
    isSubmitted: () => lastSubmitted,
  };
})();
