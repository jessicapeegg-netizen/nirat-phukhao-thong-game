/**
 * Google Apps Script สำหรับรับคะแนนจากเกม "นิราศภูเขาทอง: ล่องเรือผจญภัย"
 * และบันทึกลง Google Sheets อัตโนมัติ (รองรับการเล่นพร้อมกันทั้งห้องเรียนด้วย LockService)
 *
 * วิธีติดตั้ง:
 * 1. สร้าง Google Sheet ใหม่ -> เมนู ส่วนขยาย (Extensions) -> Apps Script
 * 2. ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดไฟล์นี้ลงไป -> กดบันทึก
 * 3. กด "ทำให้ใช้งานได้" (Deploy) -> "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 * 4. เลือกประเภทเป็น "เว็บแอป" (Web app)
 *    - ดำเนินการในฐานะ (Execute as): ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 5. คัดลอก Web App URL ไปวางในไฟล์ js/config.js ที่ช่อง GOOGLE_SCRIPT_URL
 */

const SHEET_NAME = "คะแนนนิราศภูเขาทอง";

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
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setFontWeight("bold")
      .setBackground("#4d2a10")
      .setFontColor("#fff4cc")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// ใช้เปิดลิงก์ Web App บนเบราว์เซอร์เพื่อทดสอบว่าระบบพร้อมใช้งาน
function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: "Nirat Phukhao Thong Game Sheets API",
      sheetName: SHEET_NAME,
    }),
  ).setMimeType(ContentService.MimeType.JSON);
}

// รับข้อมูลผลคะแนนแบบ POST จากหน้าเกม (GitHub Pages)
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    const sheet = getOrCreateSheet();
    const nowThai = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss");
    const statusText = data.reason === "completed" ? "ผ่านครบทุกด่าน" : "ชีวิตหมดก่อนจบ";

    sheet.appendRow([
      nowThai,
      String(data.name || "-"),
      String(data.room || "-"),
      String(data.no || "-"),
      Number(data.score || 0),
      Number(data.maxScore || 500),
      Number(data.pct || 0),
      String(data.assessment || "-"),
      Number(data.stagesCleared || 0),
      Number(data.totalStages || 25),
      Number(data.correctCount || 0),
      Number(data.totalLotusCollected || 0),
      Number(data.livesRemaining || 0),
      statusText,
    ]);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        row: sheet.getLastRow(),
      }),
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({
        ok: false,
        error: String(err && err.message ? err.message : err),
      }),
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
