// ฐานข้อมูลกลางสำหรับทั้ง "โหมดล่องเรือผจญภัย" และ "โหมดบอร์ดเกมเศรษฐีนิราศภูเขาทอง"
// อ้างอิงจากกระดาน "เกมการเดินทางสู่เจดีย์ภูเขาทอง" และไฟล์โฉนดที่ดิน 24 แห่ง + การ์ดทอง 25 ใบ + การ์ดดำ 25 ใบ

window.BOARD_DATA = (() => {
  // โฉนดที่ดินครบ 24 แห่ง (ราคาและค่าเช่าตรงตามไฟล์โฉนดที่ดิน.pdf ทุกบาท + ธีมภาพประจำสถานที่)
  const DEEDS = [
    { id: 1, name: "วังหลวง", iconTheme: "palace", group: "group1", color: "#d94e2a", buy: 1000, rent: [500, 800, 1200, 1500, 2000], houseBuy: 2000, houseSell: 1000, landSell: 5000 },
    { id: 2, name: "วัดประโคนปัก", iconTheme: "pillar", group: "group1", color: "#d94e2a", buy: 1000, rent: [500, 800, 1200, 1500, 2000], houseBuy: 2000, houseSell: 1000, landSell: 5000 },
    { id: 3, name: "โรงเหล้า", iconTheme: "distillery", group: "group1", color: "#d94e2a", buy: 1000, rent: [500, 800, 1200, 1500, 2000], houseBuy: 2000, houseSell: 1000, landSell: 5000 },

    { id: 4, name: "บางจาก", iconTheme: "palm", group: "group2", color: "#e67e22", buy: 1500, rent: [500, 800, 1200, 1500, 2000], houseBuy: 2000, houseSell: 1000, landSell: 5500 },
    { id: 5, name: "บางพลู", iconTheme: "betel", group: "group2", color: "#e67e22", buy: 1500, rent: [500, 800, 1200, 1500, 2000], houseBuy: 2000, houseSell: 1000, landSell: 5500 },
    { id: 6, name: "บางพลัด", iconTheme: "village", group: "group2", color: "#e67e22", buy: 1500, rent: [500, 800, 1200, 1500, 2000], houseBuy: 2000, houseSell: 1000, landSell: 5500 },

    { id: 7, name: "บางโพธิ์", iconTheme: "boTree", group: "group3", color: "#d4ac0d", buy: 2000, rent: [700, 1000, 1400, 1800, 2200], houseBuy: 2500, houseSell: 1200, landSell: 6000 },
    { id: 8, name: "บ้านญวน", iconTheme: "fishery", group: "group3", color: "#d4ac0d", buy: 2000, rent: [700, 1000, 1400, 1800, 2200], houseBuy: 2500, houseSell: 1200, landSell: 6000 },
    { id: 9, name: "ตลาดแก้ว", iconTheme: "market", group: "group3", color: "#d4ac0d", buy: 2000, rent: [700, 1000, 1400, 1800, 2200], houseBuy: 2500, houseSell: 1200, landSell: 6000 },

    { id: 10, name: "ตลาดขวัญ", iconTheme: "market", group: "group4", color: "#27ae60", buy: 2500, rent: [700, 1000, 1400, 1800, 2200], houseBuy: 2500, houseSell: 1200, landSell: 6500 },
    { id: 11, name: "บางธรณี", iconTheme: "riverbank", group: "group4", color: "#27ae60", buy: 2500, rent: [700, 1000, 1400, 1800, 2200], houseBuy: 2500, houseSell: 1200, landSell: 6500 },
    { id: 12, name: "เกาะเกร็ด", iconTheme: "monVillage", group: "group4", color: "#27ae60", buy: 2500, rent: [700, 1000, 1400, 1800, 2200], houseBuy: 2500, houseSell: 1200, landSell: 6500 },

    { id: 13, name: "บางพูด", iconTheme: "village", group: "group5", color: "#16a085", buy: 3000, rent: [900, 1200, 1500, 2000, 2500], houseBuy: 3000, houseSell: 1500, landSell: 7000 },
    { id: 14, name: "บ้านใหม่", iconTheme: "house", group: "group5", color: "#16a085", buy: 3000, rent: [900, 1200, 1500, 2000, 2500], houseBuy: 3000, houseSell: 1500, landSell: 7000 },
    { id: 15, name: "บางเดื่อ", iconTheme: "figTree", group: "group5", color: "#16a085", buy: 3000, rent: [900, 1200, 1500, 2000, 2500], houseBuy: 3000, houseSell: 1500, landSell: 7000 },

    { id: 16, name: "บางหลวง", iconTheme: "raft", group: "group6", color: "#2980b9", buy: 3500, rent: [900, 1200, 1500, 2000, 2500], houseBuy: 3000, houseSell: 1500, landSell: 7500 },
    { id: 17, name: "เชิงราก", iconTheme: "temple", group: "group6", color: "#2980b9", buy: 3500, rent: [900, 1200, 1500, 2000, 2500], houseBuy: 3000, houseSell: 1500, landSell: 7500 },
    { id: 18, name: "สามโคก", iconTheme: "lotusTown", group: "group6", color: "#2980b9", buy: 3500, rent: [900, 1200, 1500, 2000, 2500], houseBuy: 3000, houseSell: 1500, landSell: 7500 },

    { id: 19, name: "บ้านงิ้ว", iconTheme: "kapok", group: "group7", color: "#8e44ad", buy: 4000, rent: [1000, 1500, 2000, 2500, 3000], houseBuy: 3500, houseSell: 2000, landSell: 8000 },
    { id: 20, name: "เกาะใหญ่ราชคราม", iconTheme: "island", group: "group7", color: "#8e44ad", buy: 4000, rent: [1000, 1500, 2000, 2500, 3000], houseBuy: 3500, houseSell: 2000, landSell: 8000 },
    { id: 21, name: "กรุงเก่า", iconTheme: "palace", group: "group7", color: "#8e44ad", buy: 4500, rent: [1000, 1500, 2000, 2500, 3000], houseBuy: 3500, houseSell: 2000, landSell: 8000 },

    { id: 22, name: "จวนจอมผู้รั้ง", iconTheme: "governor", group: "group8", color: "#b03a2e", buy: 4500, rent: [1000, 1500, 2000, 2500, 3000], houseBuy: 3500, houseSell: 2000, landSell: 8500 },
    { id: 23, name: "วัดพระเมรุ", iconTheme: "temple", group: "group8", color: "#b03a2e", buy: 5000, rent: [1000, 1500, 2000, 2500, 3000], houseBuy: 3500, houseSell: 2000, landSell: 8500 },
    { id: 24, name: "เจดีย์ภูเขาทอง", iconTheme: "chedi", group: "group8", color: "#b03a2e", buy: 5000, rent: [1000, 1500, 2000, 2500, 3000], houseBuy: 3500, houseSell: 2000, landSell: 8500 },
  ];

  // ผังกระดาน 32 ช่อง วนทวนเข็มนาฬิกาตามกระดานจริง (มุม 4 ด้าน + ด้านละ 7 ช่อง = 32 ช่อง)
  // เพื่อให้จัดวางเป็นกรอบสี่เหลี่ยม 9x9 รอบกระดานได้สมมาตรสวยงาม
  const BOARD_TILES = [
    { index: 0, type: "start", name: "วัดราชบูรณะ (Start)", short: "START", desc: "จุดเริ่มต้น — ผ่านรับ +1,000 บาท" },
    { index: 1, type: "deed", deedId: 1 },
    { index: 2, type: "deed", deedId: 2 },
    { index: 3, type: "deed", deedId: 3 },
    { index: 4, type: "deed", deedId: 4 },
    { index: 5, type: "deed", deedId: 5 },
    { index: 6, type: "deed", deedId: 6 },
    { index: 7, type: "deed", deedId: 7 },
    { index: 8, type: "deed", deedId: 8 },
    { index: 9, type: "skip", name: "วัดเขมา (งานกฐิน)", short: "วัดเขมา", desc: "เที่ยวงานกฐินวัดเขมา หยุดเดิน 1 ตา" },
    { index: 10, type: "deed", deedId: 9 },
    { index: 11, type: "deed", deedId: 10 },
    { index: 12, type: "gold", name: "การ์ดสีทอง", short: "สมถวิล", desc: "จั่วการ์ดสมถวิล ยินดีชุลีกร 1 ใบ" },
    { index: 13, type: "deed", deedId: 11 },
    { index: 14, type: "deed", deedId: 12 },
    { index: 15, type: "deed", deedId: 13 },
    { index: 16, type: "gold", name: "เสี่ยงโชคการ์ดทอง", short: "เสี่ยงโชค", desc: "ลุ้นรับรางวัล จั่วการ์ดสีทอง 1 ใบ" },
    { index: 17, type: "deed", deedId: 14 },
    { index: 18, type: "deed", deedId: 15 },
    { index: 19, type: "deed", deedId: 16 },
    { index: 20, type: "deed", deedId: 17 },
    { index: 21, type: "deed", deedId: 18 },
    { index: 22, type: "black", name: "ฝันสุนทรภู่", short: "ตกอับ", desc: "หมาหลอกหลอน จั่วการ์ดสีดำ 1 ใบ" },
    { index: 23, type: "deed", deedId: 19 },
    { index: 24, type: "deed", deedId: 20 },
    { index: 25, type: "robber", name: "ถูกโจรปล้น", short: "โจรปล้น", desc: "ถูกโจรปล้นเสียเงิน 3,000 บาท" },
    { index: 26, type: "deed", deedId: 21 },
    { index: 27, type: "deed", deedId: 22 },
    { index: 28, type: "black", name: "การ์ดสีดำ", short: "ตกอับ", desc: "จั่วการ์ดตกอับ อัปประมาณ 1 ใบ" },
    { index: 29, type: "deed", deedId: 23 },
    { index: 30, type: "deed", deedId: 24 },
    { index: 31, type: "relic", name: "พบพระธาตุในดอกบัว", short: "พบพระธาตุ", desc: "โชคดีพบพระธาตุในดอกบัว รับโบนัส +2,500 บาท" },
  ];

  // การ์ดสีทอง "สมถวิล ยินดีชุลีกร" (25 ใบ) — ใช้ได้ทั้งโหมดบอร์ดเกมและโหมดล่องเรือ
  const GOLD_CARDS = [
    { id: "G01", verse: "ถึงบางโพธิ์โอ้พระศรีมหาโพธิ์ ร่มนิโรธรุกขมูลให้พูนผล", text: "โชคดีพบพระธาตุในดอกบัว รับเงินรางวัล +30,000 บาท", board: { type: "money", value: 30000 }, boat: { score: 40, lotus: 3, life: 1 } },
    { id: "G02", verse: "ถึงบางพูดพูดดีเป็นศรีศักดิ์ มีคนรักรสถ้อยอร่อยจิต", text: "พูดจาไพเราะมีผู้ใหญ่เมตตา ได้ทุนศึกษาต่อ +15,000 บาท", board: { type: "money", value: 15000 }, boat: { score: 30, lotus: 2, life: 0 } },
    { id: "G03", verse: "ขอเดชะอานุภาพพระทศพล ให้ผ่องพ้นภัยพาลสำราญกาย", text: "สุขภาพดีไม่มีโรคภัย รับเบี้ยประกันสุขภาพ +20,000 บาท", board: { type: "money", value: 20000 }, boat: { score: 25, lotus: 2, life: 1 } },
    { id: "G04", verse: "ถึงแขวงนนท์ชลมารคตลาดขวัญ มีพ่วงแพแพรพรรณเขาค้าขาย", text: "ค้าขายทางเรือได้กำไรงาม รับเงิน +5,000 บาท", board: { type: "money", value: 5000 }, boat: { score: 20, lotus: 2, life: 0 } },
    { id: "G05", verse: "ถึงบ้านญวนล้วนแต่โรงแลสะพรั่ง มีข้องขังกุ้งปลาไว้ค้าขาย", text: "ค้าขายกุ้งปลาขายดีเป็นเทน้ำเทท่า รับเงิน +4,000 บาท", board: { type: "money", value: 4000 }, boat: { score: 20, lotus: 2, life: 0 } },
    { id: "G06", verse: "ถึงสามโคกโศกถวิลถึงปิ่นเกล้า ชื่อปทุมธานีเพราะมีบัว", text: "เก็บดอกบัวปทุมธานีถวายพระ รับโบนัส +3,000 บาท", board: { type: "money", value: 3000 }, boat: { score: 15, lotus: 4, life: 0 } },
    { id: "G07", verse: "ครั้นรุ่งเช้าเข้าเป็นวันอุโบสถ เจริญรสธรรมาบูชาฉลอง", text: "ถูกรางวัลสลากงานบุญ รับเงิน +10,000 บาท", board: { type: "money", value: 10000 }, boat: { score: 30, lotus: 2, life: 0 } },
    { id: "G08", verse: "โอ้รินรินกลิ่นดอกไม้ใกล้คงคา หอมชื่นใจคลายเศร้า", text: "บรรยากาศริมน้ำสดชื่น เดินล่วงหน้าไป 3 ช่อง", board: { type: "move", value: 3 }, boat: { score: 15, lotus: 2, life: 0 } },
    { id: "G09", verse: "ลมพัดเย็นเห็นเรือเรียงเคียงขนาน พายล่องน้ำคล่องแคล่ว", text: "กระแสน้ำเป็นใจ เดินล่วงหน้าไป 4 ช่อง", board: { type: "move", value: 4 }, boat: { score: 15, lotus: 2, life: 0 } },
    { id: "G10", verse: "ถึงเขมาอารามอร่ามทอง พึ่งฉลองเลิกงานเมื่อวานซืน", text: "ร่วมอนุโมทนาบุญงานวัดเขมา รับเงินขวัญถุง +2,500 บาท", board: { type: "money", value: 2500 }, boat: { score: 15, lotus: 1, life: 1 } },
    { id: "G11", verse: "ถึงบ้านใหม่ใจจิตก็คิดอ่าน ขอให้สมคะเนเถิดเทวา", text: "อธิษฐานสมปรารถนา รับเงินสนับสนุนสร้างบ้าน +6,000 บาท", board: { type: "money", value: 6000 }, boat: { score: 20, lotus: 2, life: 0 } },
    { id: "G12", verse: "ถึงเกร็ดย่านบ้านมอญแต่ก่อนเก่า ชาวบ้านมีน้ำใจไมตรี", text: "ชาวบ้านมอญมอบเสบียงและเงินเดินทาง +3,500 บาท", board: { type: "money", value: 3500 }, boat: { score: 15, lotus: 2, life: 0 } },
    { id: "G13", verse: "ไปเจดีย์ที่ชื่อภูเขาทอง ดูสูงล่องลอยฟ้านภาลัย", text: "ใจมุ่งมั่นสู่จุดหมาย เดินล่วงหน้าไป 5 ช่อง", board: { type: "move", value: 5 }, boat: { score: 20, lotus: 2, life: 0 } },
    { id: "G14", verse: "สองฟากฝั่งก็แต่ล้วนสวนพฤกษา ออกผลดกงดงาม", text: "ขายผลไม้สวนริมคลองได้ราคาดี รับเงิน +4,500 บาท", board: { type: "money", value: 4500 }, boat: { score: 20, lotus: 2, life: 0 } },
    { id: "G15", verse: "บ้างขึ้นล่องร้องรำเล่นสำราญ ทั้งเพลงการเกี้ยวแก้กันแซ่เซ็ง", text: "ชนะประกวดขับเสภาและเพลงเรือ รับรางวัล +5,000 บาท", board: { type: "money", value: 5000 }, boat: { score: 25, lotus: 1, life: 0 } },
    { id: "G16", verse: "เคยหมอบรับกับพระจมื่นไวย แล้วลงในเรือที่นั่งบัลลังก์ทอง", text: "ได้รับเบี้ยเลี้ยงบำเหน็จราชการ +7,000 บาท", board: { type: "money", value: 7000 }, boat: { score: 25, lotus: 2, life: 0 } },
    { id: "G17", verse: "เป็นสำคัญปันแดนในแผ่นดิน มิรู้สิ้นสุดชื่อที่ลือชา", text: "ที่ดินทำเลทองมีคนขอเช่าเพิ่ม รับเงินปันผล +3,000 บาท", board: { type: "money", value: 3000 }, boat: { score: 15, lotus: 2, life: 0 } },
    { id: "G18", verse: "ถึงบางพลูคิดถึงคู่เมื่ออยู่ครอง ห่อหมากพลูส่งให้", text: "ได้รับของฝากและเงินขวัญถุงจากญาติมิตร +2,000 บาท", board: { type: "money", value: 2000 }, boat: { score: 15, lotus: 2, life: 0 } },
    { id: "G19", verse: "สู้เสียศักดิ์สังวาสพระศาสนา เป็นล่วงพ้นรนราคราคา", text: "จิตใจสงบแน่วแน่ ได้รับปัจจัยทำบุญ +3,500 บาท", board: { type: "money", value: 3500 }, boat: { score: 15, lotus: 1, life: 1 } },
    { id: "G20", verse: "ลมโชยพัดพัดเรือแล่นฉิว ผ่านคุ้งน้ำใสสะอาด", text: "เรือแล่นเร็วเป็นพิเศษ เดินล่วงหน้าไป 2 ช่อง", board: { type: "move", value: 2 }, boat: { score: 10, lotus: 2, life: 0 } },
    { id: "G21", verse: "ถึงบางหลวงเชิงรากน้ำไหลเชี่ยว พายส่งแรงได้ไว", text: "น้ำขึ้นพัดส่งเรือ เดินล่วงหน้าไป 6 ช่อง", board: { type: "move", value: 6 }, boat: { score: 20, lotus: 2, life: 0 } },
    { id: "G22", verse: "รำลึกพระคุณครูอาจารย์ สั่งสอนวิชาอักษรศาสตร์", text: "แต่งกลอนไพเราะถูกใจเจ้าเมือง รับรางวัล +8,000 บาท", board: { type: "money", value: 8000 }, boat: { score: 30, lotus: 2, life: 0 } },
    { id: "G23", verse: "เพื่อนพ้องร่วมทางไม่ทอดทิ้ง ช่วยกันพายฝ่าคลื่นลม", text: "เพื่อนร่วมทางช่วยออกค่าใช้จ่าย เก็บจากผู้เล่นอื่นคนละ 500 บาท", board: { type: "collectAll", value: 500 }, boat: { score: 20, lotus: 3, life: 0 } },
    { id: "G24", verse: "ฟ้าเปิดแดดอุ่นส่องฝั่งเจ้าพระยา สว่างไสวทั่วคุ้งน้ำ", text: "ได้เบี้ยเลี้ยงพิเศษรอบการเดินทาง +2,500 บาท", board: { type: "money", value: 2500 }, boat: { score: 15, lotus: 2, life: 0 } },
    { id: "G25", verse: "น้อมนมัสการองค์พระเจดีย์ จิตผ่องใสเป็นมงคล", text: "บุญกุศลหนุนนำ ได้รับเงินรางวัลพิเศษ +12,000 บาท", board: { type: "money", value: 12000 }, boat: { score: 35, lotus: 3, life: 1 } },
  ];

  // การ์ดสีดำ "ตกอับ อัปประมาณ" (25 ใบ) — ใช้ได้ทั้งโหมดบอร์ดเกมและโหมดล่องเรือ
  const BLACK_CARDS = [
    { id: "B01", verse: "เพราะขุกเข็ญคนพาลมารานทาง จำต้องจากวัดไปไกล", text: "โดนคนพาลกลั่นแกล้ง เสียเงินค่าเสียหาย -1,000 บาท", board: { type: "money", value: -1000 }, boat: { score: -10, life: -1 } },
    { id: "B02", verse: "โอ้บาปกรรมน้ำนรกเจียวอกเรา ให้มัวเมาเหมือนหนึ่งบ้าเป็นน่าอาย", text: "ประมาทขาดสติ (เมาแล้วขับเรือชนท่า) เสียค่าปรับ -5,000 บาท", board: { type: "money", value: -5000 }, boat: { score: -15, life: -1 } },
    { id: "B03", verse: "แม้นพูดชั่วตัวตายทำลายมิตร จะชอบผิดในมนุษย์เพราะพูดจา", text: "พูดจาหมิ่นประมาทผู้อื่น ถูกปรับค่าเสียหาย -6,000 บาท", board: { type: "money", value: -6000 }, boat: { score: -15, life: -1 } },
    { id: "B04", verse: "ถึงบางจากจากวัดพลัดพี่น้อง มามัวหมองม้วนหน้าไม่ฝ่าฝืน", text: "หลงทางน้ำต้องพายย้อนกลับ ถอยหลัง 3 ช่อง", board: { type: "move", value: -3 }, boat: { pushBack: 160, life: 0 } },
    { id: "B05", verse: "ถึงบางพลัดเหมือนพี่พลัดมาขัดเคือง ทั้งพลัดเมืองพลัดสมรมาร้อนรน", text: "พัดหลงกระแสน้ำ ถอยหลัง 4 ช่อง", board: { type: "move", value: -4 }, boat: { pushBack: 200, life: 0 } },
    { id: "B06", verse: "เหมือนคนพาลหวานนอกย่อมขมใน อุปไมยเหมือนมะเดื่อเหลือระอา", text: "ถูกคนพาลหลอกลวง เสียเงิน -3,000 บาท", board: { type: "money", value: -3000 }, boat: { score: -10, life: -1 } },
    { id: "B07", verse: "ถึงบ้านงิ้วเห็นแต่งิ้วละลิ่วสูง ด้วยหนามดกรกดาษระดะตา", text: "เรือเกี่ยวหนามริมฝั่งต้องจอดซ่อม หยุดเดิน 1 ตา", board: { type: "skip", value: 1 }, boat: { pushBack: 140, life: -1 } },
    { id: "B08", verse: "มาถึงบางธรณีทวีโศก ยามวิโยคยากใจให้สะอื้น", text: "เศร้าใจจนหมดแรงพาย หยุดพัก 1 ตา", board: { type: "skip", value: 1 }, boat: { pushBack: 120, life: 0 } },
    { id: "B09", verse: "ตลาดแก้วแล้วไม่เห็นตลาดตั้ง สองฟากฝั่งก็แต่ล้วนสวนพฤกษา", text: "หาตลาดไม่เจอต้องเสียค่าเสบียงเพิ่ม -1,500 บาท", board: { type: "money", value: -1500 }, boat: { score: -10, life: 0 } },
    { id: "B10", verse: "นี่จนใจไม่มีเท่าขี้เล็บ ขี้เกียจเก็บเลยทางมากลางหน", text: "ทำถุงเงินตกน้ำ เสียเงิน -2,000 บาท", board: { type: "money", value: -2000 }, boat: { score: -10, life: 0 } },
    { id: "B11", verse: "หมาหลอกหลอนนอนเปล่ากัดครึ่งใจ ตกใจตื่นกลางดึก", text: "ฝันร้ายนอนไม่หลับ หยุดเดิน 1 ตา", board: { type: "skip", value: 1 }, boat: { pushBack: 140, life: 0 } },
    { id: "B12", verse: "ลมมรสุมพัดแรงกลางเจ้าพระยา คลื่นซัดเรือโคลงเคลง", text: "พายุพัดเรือถอยกลับ 5 ช่อง", board: { type: "move", value: -5 }, boat: { pushBack: 220, life: -1 } },
    { id: "B13", verse: "ถึงหน้าวังดังหนึ่งใจจะขาด อาลัยอาวรณ์ถึงอดีต", text: "เหม่อลอยจนเรือพายวน กลับไปจุดเริ่มต้น (Start)", board: { type: "goto", value: 0 }, boat: { pushBack: 240, life: 0 } },
    { id: "B14", verse: "พายเรือชนขอนไม้ใหญ่กลางแม่น้ำ ท้องเรือรั่วซึม", text: "จ่ายค่าซ่อมเรือด่วน -2,500 บาท", board: { type: "money", value: -2500 }, boat: { score: -10, life: -1 } },
    { id: "B15", verse: "ฝนตกหนักมองไม่เห็นคุ้งน้ำ ต้องจอดหลบฝนริมฝั่ง", text: "ติดฝนหนัก หยุดเดิน 1 ตา", board: { type: "skip", value: 1 }, boat: { pushBack: 120, life: 0 } },
    { id: "B16", verse: "โจรสลัดน้ำจืดดักปล้นเรือพ่อค้า ริมตลิ่งเปลี่ยว", text: "โดนดักปล้นระหว่างทาง เสียเงิน -3,500 บาท", board: { type: "money", value: -3500 }, boat: { score: -15, life: -1 } },
    { id: "B17", verse: "ลืมผูกเชือกเรือไว้กับหลักท่า น้ำพัดเรือลอยห่าง", text: "เสียค่าจ้างคนตามเรือ -1,500 บาท", board: { type: "money", value: -1500 }, boat: { pushBack: 150, life: 0 } },
    { id: "B18", verse: "น้ำลดตอผุดเรือเกยตื้นกลางสันดอนทราย", text: "เรือติดตื้นต้องถอยหลัง 2 ช่อง", board: { type: "move", value: -2 }, boat: { pushBack: 140, life: 0 } },
    { id: "B19", verse: "บ้านเรือนริมน้ำชำรุดจากพายุฝน ต้องซ่อมแซมด่วน", text: "จ่ายค่าซ่อมบำรุงทรัพย์สิน -2,000 บาท", board: { type: "money", value: -2000 }, boat: { score: -10, life: 0 } },
    { id: "B20", verse: "เผลอทำไม้พายหักกลางสายน้ำ ต้องซื้อใหม่", text: "จ่ายค่าซื้อไม้พายใหม่ -1,000 บาท", board: { type: "money", value: -1000 }, boat: { pushBack: 130, life: 0 } },
    { id: "B21", verse: "ถูกเรียกเก็บภาษีผ่านด่านริมน้ำเกินคาด", text: "จ่ายค่าภาษีผ่านทาง -3,000 บาท", board: { type: "money", value: -3000 }, boat: { score: -10, life: 0 } },
    { id: "B22", verse: "น้ำวนหน้าวัดพัดเรือหมุนคว้าง เสียจังหวะการเดินทาง", text: "ถูกน้ำวนพัดถอยหลัง 3 ช่อง", board: { type: "move", value: -3 }, boat: { pushBack: 180, life: 0 } },
    { id: "B23", verse: "ตากน้ำค้างยามดึกจนจับไข้ ต้องซื้อยาต้มรักษาตัว", text: "จ่ายค่ายารักษาตัว -2,000 บาท", board: { type: "money", value: -2000 }, boat: { score: -10, life: -1 } },
    { id: "B24", verse: "โฉนดที่ดินมีปัญหาต้องเสียค่าธรรมเนียมรังวัดใหม่", text: "จ่ายค่าธรรมเนียมรังวัด -4,000 บาท", board: { type: "money", value: -4000 }, boat: { score: -15, life: 0 } },
    { id: "B25", verse: "ถูกเรียกเก็บค่าปรับผิดกฎจราจรทางน้ำ", text: "แบ่งจ่ายค่าชดเชยให้ผู้เล่นอื่นคนละ 500 บาท", board: { type: "payAll", value: 500 }, boat: { score: -10, life: -1 } },
  ];

  const DEED_BY_ID = {};
  DEEDS.forEach((d) => {
    DEED_BY_ID[d.id] = d;
  });

  return {
    DEEDS,
    DEED_BY_ID,
    BOARD_TILES,
    GOLD_CARDS,
    BLACK_CARDS,
  };
})();
