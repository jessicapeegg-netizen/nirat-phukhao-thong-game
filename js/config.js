// การตั้งค่าหลักของเกม นิราศภูเขาทอง: ล่องเรือผจญภัย
// แก้ไขค่าต่างๆ ได้ที่นี่โดยไม่ต้องแตะโค้ดระบบหลัก
window.GAME_CONFIG = {
  // วาง Web App URL ที่ได้จากการ Deploy Google Apps Script (ไฟล์ gas/Code.gs)
  // ตัวอย่าง: "https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxx/exec"
  // หากยังเว้นว่างไว้ เกมจะยังเล่นได้ปกติและแจ้งว่ายังไม่ได้เชื่อมต่อ Google Sheet
  GOOGLE_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbxAY8zPnrcs1bjxd9WnMUY9KRM47W09c-KI2uCzo_uld9dqfelB8mtGUb2nkvyx3Orw/exec",

  // ชื่อเกมและรายละเอียดบนเกียรติบัตร (ปรับชื่อโรงเรียนและครูผู้สอนได้ที่นี่)
  GAME_TITLE: "นิราศภูเขาทอง: ล่องเรือผจญภัย",
  GAME_SUBTITLE: "ตามรอยวรรณคดีสุนทรภู่ 26 สถานที่สำคัญ",
  CERT_ORG: "สื่อการเรียนรู้วิชาภาษาไทย (วรรณคดีนิราศภูเขาทอง)",
  SCHOOL_NAME: "กลุ่มสาระการเรียนรู้ภาษาไทย",
  TEACHER_NAME: "ครูผู้สอนวิชาภาษาไทย",
  TEACHER_TITLE: "ผู้รับรองผลการเรียนรู้",
  SHOW_CERT_DATE: true,

  // ค่าพื้นฐานของเกมเพลย์
  INITIAL_LIFE: 5,
  MAX_LIFE: 8,
  SCORE_PER_STAGE: 20,
  LOTUS_FOR_EXTRA_LIFE: 10,
  LOTUS_COUNT: 72,
  PLAYER_SPEED: 5.2,
  JUMP_VELOCITY: -14.2,
  GRAVITY: 0.65,

  // หากตั้งเป็น false ตอบคำถามผิดจะไม่ลดชีวิตต่ำกว่า 1 ดวง (นักเรียนสามารถเล่นให้จบครบ 25 ด่านได้)
  // หากตั้งเป็น true ตอบผิดจนชีวิตเหลือ 0 จะจบเกมทันที
  ALLOW_GAME_OVER_ON_WRONG_ANSWER: false,

  // เกณฑ์การประเมินผล (%)
  ASSESSMENT_TIERS: [
    { minPct: 80, label: "ดีเยี่ยม" },
    { minPct: 70, label: "ดี" },
    { minPct: 60, label: "ปานกลาง" },
    { minPct: 50, label: "พอใช้" },
    { minPct: 0, label: "ปรับปรุง" },
  ],
};
