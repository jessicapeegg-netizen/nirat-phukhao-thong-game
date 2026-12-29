// การตั้งค่าหลักของเกม นิราศภูเขาทอง (2-in-1)
// รองรับการอัปเดตค่าอัตโนมัติจากหน้าหลังบ้านครู (admin.html) ผ่าน Google Sheets และ localStorage
window.GAME_CONFIG = {
  GOOGLE_SCRIPT_URL:
    "https://script.google.com/macros/s/AKfycbxAY8zPnrcs1bjxd9WnMUY9KRM47W09c-KI2uCzo_uld9dqfelB8mtGUb2nkvyx3Orw/exec",

  // ชื่อเกมและรายละเอียดบนเกียรติบัตร
  GAME_TITLE: "นิราศภูเขาทอง: ล่องเรือผจญภัย",
  GAME_SUBTITLE: "ตามรอยวรรณคดีสุนทรภู่ 26 สถานที่สำคัญ",
  CERT_ORG: "สื่อการเรียนรู้วิชาภาษาไทย (วรรณคดีนิราศภูเขาทอง)",
  SCHOOL_NAME: "กลุ่มสาระการเรียนรู้ภาษาไทย",
  TEACHER_NAME: "ครูผู้สอนวิชาภาษาไทย",
  TEACHER_TITLE: "ผู้รับรองผลการเรียนรู้",
  SHOW_CERT_DATE: true,

  // ตั้งค่าโหมดที่ 1: เกมล่องเรือผจญภัย
  INITIAL_LIFE: 5,
  MAX_LIFE: 8,
  SCORE_PER_STAGE: 20,
  LOTUS_FOR_EXTRA_LIFE: 10,
  LOTUS_COUNT: 72,
  PLAYER_SPEED: 5.2,
  JUMP_VELOCITY: -14.2,
  GRAVITY: 0.65,
  ALLOW_GAME_OVER_ON_WRONG_ANSWER: false,
  BOAT_EXAM_MODE: false,       // true = โหมดสอบจริง (ซ่อนเฉลยทันที, จับเวลาจำกัด, สุ่มลำดับคำถาม)
  BOAT_EXAM_TIME_MIN: 15,      // เวลาจำกัดในโหมดสอบจริง (นาที)
  BOAT_ENABLE_COMBO: true,     // เปิดระบบคอมโบ + โบนัสความเร็ว
  BOAT_ENABLE_BOSS: true,      // เปิดด่านบอส/มินิเกมคั่นกลาง 2 ด่าน

  // ตั้งค่าโหมดที่ 2: บอร์ดเกมเศรษฐีนิราศภูเขาทอง
  BOARD_START_MONEY: 10000,
  BOARD_PASS_START: 1000,
  BOARD_ODD_EVEN_USES: 3,
  // "hybrid" = เด้งคำถามทุกช่อง ตอบถูกได้โบนัส+ส่วนลด / ตอบผิดซื้อราคาเต็มได้
  // "strict" = เด้งคำถามทุกช่อง ต้องตอบถูกถึงซื้อที่ดิน/สร้างบ้านได้
  // "optional" = เลือกกดตอบคำถามเองเมื่ออยากได้ส่วนลด
  BOARD_QUIZ_MODE: "hybrid",
  BOARD_QUIZ_BONUS: 500,
  BOARD_QUIZ_BUY_DISCOUNT: 30, // เปอร์เซ็นต์ส่วนลดซื้อที่ดิน/สร้างบ้านเมื่อตอบถูก
  BOARD_QUIZ_RENT_DISCOUNT: 50, // เปอร์เซ็นต์ส่วนลดค่าเช่าเมื่อตอบถูก (100 = ฟรีค่าเช่า)

  // เกณฑ์การประเมินผล (%)
  ASSESSMENT_TIERS: [
    { minPct: 80, label: "ดีเยี่ยม" },
    { minPct: 70, label: "ดี" },
    { minPct: 60, label: "ปานกลาง" },
    { minPct: 50, label: "พอใช้" },
    { minPct: 0, label: "ปรับปรุง" },
  ],
};

// โหลดค่าตั้งค่าจากแคชทันที + ดึงล่าสุดจาก Google Sheets แบบพื้นหลัง
(function initLiveConfig() {
  const CACHE_KEY = "nirat_remote_settings_v1";
  const applySettings = (obj) => {
    if (!obj || typeof obj !== "object") return;
    Object.keys(obj).forEach((k) => {
      if (k in window.GAME_CONFIG && k !== "GOOGLE_SCRIPT_URL" && k !== "ASSESSMENT_TIERS") {
        window.GAME_CONFIG[k] = obj[k];
      }
    });
  };

  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) applySettings(JSON.parse(cached));
  } catch (_) {}

  window.loadRemoteGameConfig = async function () {
    const url = (window.GAME_CONFIG.GOOGLE_SCRIPT_URL || "").trim();
    if (!url) return window.GAME_CONFIG;
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}action=get_settings&t=${Date.now()}`, { redirect: "follow" });
      if (!res.ok) return window.GAME_CONFIG;
      const data = await res.json();
      if (data && data.ok && data.settings) {
        applySettings(data.settings);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(data.settings));
        } catch (_) {}
      }
    } catch (_) {}
    return window.GAME_CONFIG;
  };

  window.loadRemoteGameConfig();
})();
