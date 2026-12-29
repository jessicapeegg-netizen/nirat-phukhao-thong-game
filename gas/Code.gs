/**
 * Google Apps Script สำหรับเกม "นิราศภูเขาทอง" (2-in-1 + ระบบหลังบ้านตั้งค่าเกม)
 * - แท็บ "คะแนนนิราศภูเขาทอง": เก็บผลคะแนนนักเรียนทั้งโหมดล่องเรือและโหมดบอร์ดเกม + ดึง Leaderboard
 * - แท็บ "ตั้งค่าเกม": เก็บค่าตั้งค่าหลังบ้านครู (ชื่อโรงเรียน, ชื่อครู, กติกาคำถาม, โบนัส, ส่วนลด, เงินเริ่มต้น ฯลฯ)
 *
 * วิธีอัปเดตเมื่อแก้โค้ดนี้:
 * Deploy -> Manage deployments -> กดรูปดินสอ -> Version: New version -> Deploy (URL เดิมไม่เปลี่ยน)
 */

const SHEET_NAME = "คะแนนนิราศภูเขาทอง";
const SETTINGS_SHEET_NAME = "ตั้งค่าเกม";
const DEFAULT_ADMIN_PIN = "1234";

const HEADERS = [
  "วัน-เวลา (ไทย)",
  "ชื่อ-นามสกุล",
  "ห้องเรียน",
  "เลขที่",
  "คะแนนที่ได้",
  "คะแนนเต็ม",
  "ร้อยละ (%)",
  "ผลประเมิน",
  "ด่านที่ผ่าน",
  "ด่านทั้งหมด",
  "ตอบถูก (ข้อ)",
  "ดอกบัวที่เก็บได้",
  "ชีวิตคงเหลือ",
  "สถานะจบเกม",
  "เวลาที่ใช้ (วินาที)",
  "ด่านที่ตอบผิด",
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet
      .getRange(1, 1, 1, HEADERS.length)
      .setFontWeight("bold")
      .setBackground("#4d2a10")
      .setFontColor("#fff4cc")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < HEADERS.length) {
    // อัปเกรดหัวตารางเดิมให้รองรับคอลัมน์เวลาและด่านที่ตอบผิดโดยไม่กระทบข้อมูลเก่า
    for (var c = sheet.getLastColumn() + 1; c <= HEADERS.length; c++) {
      sheet
        .getRange(1, c)
        .setValue(HEADERS[c - 1])
        .setFontWeight("bold")
        .setBackground("#4d2a10")
        .setFontColor("#fff4cc")
        .setHorizontalAlignment("center");
    }
  }
  return sheet;
}

function getOrCreateSettingsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SETTINGS_SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["คีย์ตั้งค่า (Key)", "ค่า (Value)"]);
    sheet
      .getRange(1, 1, 1, 2)
      .setFontWeight("bold")
      .setBackground("#1b5e7a")
      .setFontColor("#ffffff");
    sheet.appendRow(["ADMIN_PIN", "'" + DEFAULT_ADMIN_PIN]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readSettingsObject(includePin) {
  const sheet = getOrCreateSettingsSheet();
  const lastRow = sheet.getLastRow();
  const out = {};
  if (lastRow >= 2) {
    const vals = sheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues();
    for (let i = 0; i < vals.length; i++) {
      const k = String(vals[i][0] || "").trim();
      const v = String(vals[i][1] || "").trim();
      if (!k) continue;
      if (k === "ADMIN_PIN" && !includePin) continue;
      if (v === "true") out[k] = true;
      else if (v === "false") out[k] = false;
      else if (v !== "" && !isNaN(Number(v)) && k !== "ADMIN_PIN") out[k] = Number(v);
      else out[k] = v;
    }
  }
  return out;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// GET: ทดสอบสถานะ / ดึง Leaderboard (?action=leaderboard) / ดึงค่าตั้งค่า (?action=get_settings)
function doGet(e) {
  const action = e && e.parameter && e.parameter.action ? String(e.parameter.action) : "";

  if (action === "get_settings") {
    try {
      return jsonOut({ ok: true, settings: readSettingsObject(false) });
    } catch (err) {
      return jsonOut({ ok: false, error: String(err) });
    }
  }

  if (action === "analytics") {
    try {
      const sheet = getOrCreateSheet();
      const lastRow = sheet.getLastRow();
      const stageWrongCounts = {};
      let totalRuns = 0;
      if (lastRow >= 2) {
        const cols = Math.min(sheet.getLastColumn(), HEADERS.length);
        const values = sheet.getRange(2, 1, lastRow - 1, cols).getDisplayValues();
        for (let i = 0; i < values.length; i++) {
          const r = values[i];
          if (!r[1] || String(r[1]).indexOf("[บอร์ดเกม]") === 0) continue;
          totalRuns++;
          const wrongStr = String(r[15] || "").trim();
          if (wrongStr) {
            const parts = wrongStr.split(",");
            for (let j = 0; j < parts.length; j++) {
              const sid = String(parts[j] || "").trim();
              if (sid) stageWrongCounts[sid] = (stageWrongCounts[sid] || 0) + 1;
            }
          }
        }
      }
      return jsonOut({ ok: true, totalRuns: totalRuns, stageWrongCounts: stageWrongCounts });
    } catch (err) {
      return jsonOut({ ok: false, error: String(err) });
    }
  }

  if (action === "leaderboard") {
    try {
      const sheet = getOrCreateSheet();
      const lastRow = sheet.getLastRow();
      const rows = [];
      if (lastRow >= 2) {
        const cols = Math.min(sheet.getLastColumn(), HEADERS.length);
        const values = sheet.getRange(2, 1, lastRow - 1, cols).getDisplayValues();
        for (let i = 0; i < values.length; i++) {
          const r = values[i];
          if (!r[1]) continue;
          rows.push({
            timestamp: String(r[0] || ""),
            name: String(r[1] || ""),
            room: String(r[2] || "-"),
            no: String(r[3] || "-"),
            score: Number(String(r[4] || "0").replace(/,/g, "")),
            maxScore: Number(String(r[5] || "520").replace(/,/g, "")),
            pct: Number(String(r[6] || "0").replace(/,/g, "")),
            assessment: String(r[7] || ""),
            stagesCleared: Number(String(r[8] || "0").replace(/,/g, "")),
            totalStages: Number(String(r[9] || "26").replace(/,/g, "")),
            elapsedSec: Number(String(r[14] || "0").replace(/,/g, "")) || 0,
            mode: String(r[1] || "").indexOf("[บอร์ดเกม]") === 0 ? "board" : "boat",
          });
        }
      }
      rows.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        if (b.pct !== a.pct) return b.pct - a.pct;
        const ta = a.elapsedSec > 0 ? a.elapsedSec : 999999;
        const tb = b.elapsedSec > 0 ? b.elapsedSec : 999999;
        return ta - tb;
      });
      return jsonOut({ ok: true, rows: rows.slice(0, 100) });
    } catch (err) {
      return jsonOut({ ok: false, error: String(err) });
    }
  }

  return jsonOut({
    ok: true,
    service: "Nirat Phukhao Thong Game Sheets API",
    sheetName: SHEET_NAME,
    settingsSheet: SETTINGS_SHEET_NAME,
  });
}

// POST: บันทึกคะแนนนักเรียน (ค่าเริ่มต้น) หรือบันทึกค่าตั้งค่าหลังบ้าน (action === "save_settings")
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    if (data.action === "save_settings") {
      const current = readSettingsObject(true);
      const expectedPin = String(current.ADMIN_PIN || DEFAULT_ADMIN_PIN);
      if (String(data.pin || "") !== expectedPin) {
        return jsonOut({ ok: false, error: "รหัส PIN ไม่ถูกต้อง" });
      }
      const nextSettings = data.settings || {};
      const sheet = getOrCreateSettingsSheet();
      const merged = Object.assign({}, current, nextSettings);
      if (data.newPin && String(data.newPin).trim().length >= 4) {
        merged.ADMIN_PIN = String(data.newPin).trim();
      } else {
        merged.ADMIN_PIN = expectedPin;
      }

      const lastRow = sheet.getLastRow();
      if (lastRow >= 2) {
        sheet.getRange(2, 1, lastRow - 1, 2).clearContent();
      }
      const entries = Object.keys(merged).map(function (k) {
        return [k, "'" + String(merged[k])];
      });
      if (entries.length) {
        sheet.getRange(2, 1, entries.length, 2).setValues(entries);
      }
      return jsonOut({ ok: true, savedKeys: entries.length });
    }

    const sheet = getOrCreateSheet();
    const nowThai = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss");
    const statusText =
      data.reason === "completed"
        ? "ผ่านครบทุกด่าน"
        : data.reason === "time_up"
          ? "หมดเวลาสอบ"
          : "จบก่อนครบทุกด่าน";

    sheet.appendRow([
      "'" + nowThai,
      "'" + String(data.name || "-"),
      "'" + String(data.room || "-"),
      "'" + String(data.no || "-"),
      Number(data.score || 0),
      Number(data.maxScore || 520),
      Number(data.pct || 0),
      String(data.assessment || "-"),
      Number(data.stagesCleared || 0),
      Number(data.totalStages || 26),
      Number(data.correctCount || 0),
      Number(data.totalLotusCollected || 0),
      Number(data.livesRemaining || 0),
      statusText,
      Number(data.elapsedSec || 0),
      "'" + String(data.wrongStages || ""),
    ]);

    return jsonOut({ ok: true, row: sheet.getLastRow() });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
