// ระบบวาดกราฟิกเวกเตอร์ (SVG + Canvas 2D) ต้นฉบับของเกม
// ไม่พึ่งพาไฟล์รูปภาพภายนอก โหลดเร็วและคมชัดทุกความละเอียดจอ
window.GameArt = (() => {
  function svgToDataUri(svg) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.trim());
  }

  // ไอคอนดอกบัว (ใช้ทั้งบน HUD, หน้าเริ่มเกม และใน Canvas)
  const LOTUS_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="petalG" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffd9ec"/>
          <stop offset="65%" stop-color="#ff6eb4"/>
          <stop offset="100%" stop-color="#d63384"/>
        </radialGradient>
        <linearGradient id="leafG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#6cd67e"/>
          <stop offset="100%" stop-color="#227a3d"/>
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="76" rx="38" ry="12" fill="url(#leafG)" stroke="#165229" stroke-width="3"/>
      <path d="M50 72 C25 70 12 52 22 36 C34 42 44 55 50 72Z" fill="url(#petalG)" stroke="#8c1d52" stroke-width="2.5"/>
      <path d="M50 72 C75 70 88 52 78 36 C66 42 56 55 50 72Z" fill="url(#petalG)" stroke="#8c1d52" stroke-width="2.5"/>
      <path d="M50 72 C32 62 24 38 35 22 C45 32 48 52 50 72Z" fill="url(#petalG)" stroke="#8c1d52" stroke-width="2.5"/>
      <path d="M50 72 C68 62 76 38 65 22 C55 32 52 52 50 72Z" fill="url(#petalG)" stroke="#8c1d52" stroke-width="2.5"/>
      <path d="M50 74 C38 56 38 30 50 14 C62 30 62 56 50 74Z" fill="#ff9fd0" stroke="#8c1d52" stroke-width="2.5"/>
      <circle cx="50" cy="54" r="7" fill="#ffd447" stroke="#b57d00" stroke-width="2"/>
    </svg>
  `;

  // สร้างไอคอน SVG ประจำสถานที่ตามธีม
  function createLandmarkSvg(theme) {
    const baseBg = (c1, c2) => `
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="22" fill="url(#bg)" stroke="#6b3f16" stroke-width="4"/>
    `;

    const water = `<path d="M8 94 Q32 86 60 94 T112 94 L112 112 Q112 116 108 116 L12 116 Q8 116 8 112 Z" fill="#2b94bd" opacity="0.85"/>`;
    let art = "";

    switch (theme) {
      case "temple":
        art = `
          ${baseBg("#fff2cc", "#ffd27d")}
          <polygon points="60,16 67,38 53,38" fill="#f5b726" stroke="#7a451b" stroke-width="2.5"/>
          <polygon points="60,30 96,58 24,58" fill="#d94e2a" stroke="#6b2511" stroke-width="3"/>
          <polygon points="60,42 90,64 30,64" fill="#f27435" stroke="#6b2511" stroke-width="2.5"/>
          <rect x="34" y="64" width="52" height="32" fill="#fff9eb" stroke="#6b3f16" stroke-width="3"/>
          <rect x="52" y="72" width="16" height="24" rx="8" fill="#8b4d1e"/>
          ${water}
        `;
        break;
      case "palace":
        art = `
          ${baseBg("#ffe8a3", "#f7b267")}
          <polygon points="60,12 66,34 54,34" fill="#ffd447" stroke="#7a451b" stroke-width="2"/>
          <polygon points="34,26 39,44 29,44" fill="#ffd447" stroke="#7a451b" stroke-width="2"/>
          <polygon points="86,26 91,44 81,44" fill="#ffd447" stroke="#7a451b" stroke-width="2"/>
          <polygon points="60,32 98,58 22,58" fill="#c93b2b" stroke="#6b1d14" stroke-width="3"/>
          <rect x="24" y="58" width="72" height="36" fill="#fffdf5" stroke="#6b3f16" stroke-width="3"/>
          <rect x="40" y="66" width="10" height="18" fill="#f4b942"/>
          <rect x="55" y="66" width="10" height="28" rx="4" fill="#8b4d1e"/>
          <rect x="70" y="66" width="10" height="18" fill="#f4b942"/>
          ${water}
        `;
        break;
      case "chedi":
        art = `
          ${baseBg("#dff4ff", "#ffe39f")}
          <polygon points="60,10 64,28 56,28" fill="#ffcf40" stroke="#7a451b" stroke-width="2"/>
          <path d="M44 58 Q60 22 76 58 Z" fill="#fff8e1" stroke="#7a451b" stroke-width="3"/>
          <rect x="36" y="58" width="48" height="14" rx="3" fill="#ffdf7a" stroke="#7a451b" stroke-width="3"/>
          <rect x="26" y="72" width="68" height="14" rx="3" fill="#fff4d2" stroke="#7a451b" stroke-width="3"/>
          <rect x="18" y="86" width="84" height="12" rx="3" fill="#e8c16b" stroke="#7a451b" stroke-width="3"/>
        `;
        break;
      case "raft":
        art = `
          ${baseBg("#d7f3ff", "#8fd3f4")}
          <path d="M18 76 Q60 92 102 72 L94 86 Q60 98 26 86 Z" fill="#d99a26" stroke="#6b3f16" stroke-width="3"/>
          <rect x="44" y="50" width="32" height="24" rx="4" fill="#c93b2b" stroke="#6b1d14" stroke-width="2.5"/>
          <polygon points="60,34 82,52 38,52" fill="#ffd447" stroke="#7a451b" stroke-width="2.5"/>
          ${water}
        `;
        break;
      case "pillar":
        art = `
          ${baseBg("#e8f5e9", "#a5d6a7")}
          <rect x="48" y="24" width="24" height="66" rx="10" fill="#8d8a84" stroke="#45433e" stroke-width="3"/>
          <rect x="38" y="82" width="44" height="12" rx="4" fill="#6d6a64" stroke="#45433e" stroke-width="2.5"/>
          <circle cx="60" cy="40" r="5" fill="#ffd447"/>
          ${water}
        `;
        break;
      case "distillery":
        art = `
          ${baseBg("#f5e6d3", "#d4a373")}
          <circle cx="72" cy="24" r="8" fill="#fff" opacity="0.8"/>
          <circle cx="82" cy="18" r="10" fill="#fff" opacity="0.65"/>
          <rect x="64" y="34" width="14" height="28" fill="#6b4423" stroke="#3d2410" stroke-width="2.5"/>
          <rect x="26" y="54" width="68" height="40" rx="6" fill="#a86432" stroke="#4a2810" stroke-width="3"/>
          <polygon points="20,56 60,34 100,56" fill="#7a3e18" stroke="#3d2410" stroke-width="3"/>
          ${water}
        `;
        break;
      case "palm":
      case "boTree":
      case "figTree":
      case "kapok": {
        const leafColor =
          theme === "boTree"
            ? "#2d8a4e"
            : theme === "kapok"
              ? "#c94c2c"
              : theme === "figTree"
                ? "#4c9a2a"
                : "#3aa655";
        art = `
          ${baseBg("#e6f7e9", "#b7e4c7")}
          <rect x="52" y="54" width="16" height="42" rx="4" fill="#7c4d25" stroke="#4a2810" stroke-width="3"/>
          <circle cx="60" cy="44" r="24" fill="${leafColor}" stroke="#1e5631" stroke-width="3"/>
          <circle cx="40" cy="52" r="16" fill="${leafColor}" stroke="#1e5631" stroke-width="2.5"/>
          <circle cx="80" cy="52" r="16" fill="${leafColor}" stroke="#1e5631" stroke-width="2.5"/>
          ${theme === "figTree" ? '<circle cx="52" cy="48" r="4" fill="#ff7043"/><circle cx="68" cy="42" r="4" fill="#ff7043"/>' : ""}
          ${theme === "kapok" ? '<line x1="52" y1="68" x2="45" y2="65" stroke="#3d2410" stroke-width="3"/><line x1="68" y1="74" x2="75" y2="71" stroke="#3d2410" stroke-width="3"/>' : ""}
          ${water}
        `;
        break;
      }
      case "betel":
      case "lotusTown":
        art = `
          ${baseBg("#ffe6f2", "#ffd6a5")}
          <ellipse cx="60" cy="76" rx="34" ry="12" fill="#3da35d" stroke="#1e5631" stroke-width="2.5"/>
          <path d="M60 72 C42 54 44 26 60 18 C76 26 78 54 60 72Z" fill="#ff7eb9" stroke="#9d174d" stroke-width="2.5"/>
          <path d="M60 72 C34 66 26 46 38 34 C48 44 54 58 60 72Z" fill="#ff9ecd" stroke="#9d174d" stroke-width="2.5"/>
          <path d="M60 72 C86 66 94 46 82 34 C72 44 66 58 60 72Z" fill="#ff9ecd" stroke="#9d174d" stroke-width="2.5"/>
          <circle cx="60" cy="52" r="7" fill="#ffd447"/>
          ${water}
        `;
        break;
      case "fishery":
      case "market":
        art = `
          ${baseBg("#e0f7fa", "#ffe5b4")}
          <polygon points="22,52 60,30 98,52" fill="#e07a2f" stroke="#6b3410" stroke-width="3"/>
          <rect x="28" y="52" width="64" height="36" fill="#fff3d6" stroke="#6b3f16" stroke-width="3"/>
          <rect x="34" y="64" width="52" height="14" rx="4" fill="#d97706"/>
          <circle cx="44" cy="62" r="6" fill="#ef4444"/>
          <circle cx="60" cy="62" r="6" fill="#22c55e"/>
          <circle cx="76" cy="62" r="6" fill="#eab308"/>
          ${water}
        `;
        break;
      case "island":
      case "riverbank":
        art = `
          ${baseBg("#d4f1ff", "#ffd8a8")}
          <path d="M16 90 Q60 48 104 90 Z" fill="#4f9d69" stroke="#225736" stroke-width="3"/>
          <circle cx="60" cy="52" r="14" fill="#2d6a4f" stroke="#1b4332" stroke-width="2.5"/>
          <rect x="57" y="62" width="6" height="16" fill="#6b3f16"/>
          ${water}
        `;
        break;
      case "goldCard":
        art = `
          ${baseBg("#fff9db", "#f5b726")}
          <circle cx="60" cy="56" r="34" fill="#fff4b8" opacity="0.75"/>
          <polygon points="60,16 69,42 96,42 74,58 82,84 60,68 38,84 46,58 24,42 51,42" fill="#ffd43b" stroke="#8a5200" stroke-width="3"/>
          <circle cx="60" cy="54" r="10" fill="#fffdf0"/>
          <path d="M24 96 Q60 84 96 96" fill="none" stroke="#8a5200" stroke-width="3.5" stroke-linecap="round"/>
        `;
        break;
      case "blackCard":
        art = `
          ${baseBg("#3b3447", "#18151f")}
          <ellipse cx="52" cy="44" rx="24" ry="15" fill="#5b5369" stroke="#231e2c" stroke-width="2.5"/>
          <ellipse cx="72" cy="48" rx="20" ry="13" fill="#4c4459" stroke="#231e2c" stroke-width="2.5"/>
          <polygon points="64,46 46,72 59,72 52,98 78,66 64,66" fill="#ff6b6b" stroke="#fff0f0" stroke-width="2"/>
        `;
        break;
      case "robber":
        art = `
          ${baseBg("#ffd6d6", "#d9534f")}
          <circle cx="60" cy="48" r="22" fill="#f7c797" stroke="#4a1c1c" stroke-width="3"/>
          <rect x="38" y="38" width="44" height="13" rx="6" fill="#231f20"/>
          <circle cx="51" cy="45" r="3" fill="#fff"/>
          <circle cx="69" cy="45" r="3" fill="#fff"/>
          <path d="M22 86 Q60 100 98 84 L92 96 Q60 106 28 96 Z" fill="#5c2810" stroke="#2e1306" stroke-width="3"/>
          <circle cx="84" cy="70" r="11" fill="#ffd447" stroke="#7a451b" stroke-width="2.5"/>
          <text x="84" y="75" text-anchor="middle" font-size="13" font-weight="bold" fill="#5c3312">฿</text>
        `;
        break;
      case "relic":
        art = `
          ${baseBg("#fff0f6", "#ffd6a5")}
          <circle cx="60" cy="44" r="24" fill="#fff3b0" opacity="0.85"/>
          <circle cx="60" cy="44" r="12" fill="#ffffff" stroke="#d98218" stroke-width="3"/>
          <path d="M60 88 C32 82 22 60 36 48 C46 58 54 72 60 88Z" fill="#ff7eb9" stroke="#9d174d" stroke-width="2.5"/>
          <path d="M60 88 C88 82 98 60 84 48 C74 58 66 72 60 88Z" fill="#ff7eb9" stroke="#9d174d" stroke-width="2.5"/>
          <path d="M60 90 C44 74 46 54 60 44 C74 54 76 74 60 90Z" fill="#ffa6d0" stroke="#9d174d" stroke-width="2.5"/>
          <ellipse cx="60" cy="94" rx="34" ry="8" fill="#3da35d" stroke="#1e5631" stroke-width="2.5"/>
        `;
        break;
      case "startFlag":
        art = `
          ${baseBg("#fff2b2", "#ffad42")}
          <rect x="34" y="22" width="7" height="74" rx="3" fill="#6b3f16"/>
          <polygon points="41,24 94,38 41,54" fill="#d94e2a" stroke="#6b1d14" stroke-width="3"/>
          <circle cx="58" cy="39" r="5" fill="#ffd447"/>
          ${water}
        `;
        break;
      case "kathin":
        art = `
          ${baseBg("#d7f3ff", "#ffe599")}
          <polygon points="60,22 92,48 28,48" fill="#d94e2a" stroke="#6b1d14" stroke-width="3"/>
          <rect x="36" y="48" width="48" height="38" fill="#fff9eb" stroke="#6b3f16" stroke-width="3"/>
          <circle cx="28" cy="64" r="10" fill="#ff9f1c" stroke="#7a451b" stroke-width="2.5"/>
          <circle cx="92" cy="64" r="10" fill="#ff9f1c" stroke="#7a451b" stroke-width="2.5"/>
          <rect x="52" y="60" width="16" height="26" rx="7" fill="#8b4d1e"/>
          ${water}
        `;
        break;
      default:
        // village, monVillage, house, governor
        art = `
          ${baseBg("#fff4d2", "#f9c784")}
          <polygon points="20,56 60,26 100,56" fill="#b45309" stroke="#5c2805" stroke-width="3"/>
          <rect x="30" y="56" width="60" height="36" fill="#fde68a" stroke="#6b3f16" stroke-width="3"/>
          <rect x="50" y="66" width="20" height="26" rx="3" fill="#92400e"/>
          <rect x="36" y="64" width="10" height="10" fill="#7dd3fc" stroke="#6b3f16" stroke-width="2"/>
          <rect x="74" y="64" width="10" height="10" fill="#7dd3fc" stroke="#6b3f16" stroke-width="2"/>
          ${water}
        `;
        break;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${art}</svg>`;
  }

  const lotusDataUri = svgToDataUri(LOTUS_SVG);
  const lotusImg = new Image();
  lotusImg.src = lotusDataUri;

  const themeCache = {};
  function getLandmarkDataUri(theme) {
    if (!themeCache[theme]) {
      const uri = svgToDataUri(createLandmarkSvg(theme));
      const image = new Image();
      image.src = uri;
      themeCache[theme] = { uri, image };
    }
    return themeCache[theme];
  }

  // วาดเรือไทยพร้อมตัวละครสุนทรภู่ (รองรับ 3 สกิน: maad, sampan, hong + โล่ดอกบัว + ออร่าพายทอง/คอมโบ)
  function drawPlayerBoat(ctx, px, py, dir, timeMs, hitCool, opts) {
    const o = opts || {};
    const skin = o.skin || "maad";
    const hasShield = !!o.hasShield;
    const boostGlow = !!o.boostGlow;
    const comboLevel = o.comboLevel || 0;

    ctx.save();
    ctx.translate(px, py);
    if (hitCool > 0 && Math.floor(hitCool / 5) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    if (dir < 0) ctx.scale(-1, 1);

    const bob = Math.sin(timeMs / 260) * 3;
    ctx.translate(0, bob);

    // แสงออร่าเมื่อได้คอมโบสูงหรือเปิดพายทอง
    if (boostGlow || comboLevel >= 2) {
      const pulse = 0.22 + Math.sin(timeMs / 150) * 0.08;
      const grad = ctx.createRadialGradient(0, -34, 14, 0, -34, 108);
      grad.addColorStop(0, boostGlow ? `rgba(255, 224, 92, ${pulse + 0.25})` : `rgba(255, 184, 48, ${pulse + 0.14})`);
      grad.addColorStop(1, "rgba(255, 200, 60, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -34, 108, 0, Math.PI * 2);
      ctx.fill();
    }

    // ไม้พายด้านหลัง (สีทองเมื่อเปิดพายทอง)
    const paddleAngle = Math.sin(timeMs / (boostGlow ? 110 : 200)) * 0.32;
    ctx.save();
    ctx.translate(-34, -14);
    ctx.rotate(paddleAngle);
    ctx.strokeStyle = boostGlow ? "#d98218" : "#5c3317";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-10, 44);
    ctx.stroke();
    ctx.fillStyle = boostGlow ? "#ffd43b" : "#8b4d1e";
    ctx.beginPath();
    ctx.ellipse(-12, 48, 8, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ตัวละครสุนทรภู่ (จีวรสีกรัก/เหลืองทอง)
    // ลำตัว
    ctx.fillStyle = "#e08b22";
    ctx.strokeStyle = "#7a3e08";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-24, -76, 48, 52, 16);
    ctx.fill();
    ctx.stroke();

    // สังฆาฏิพาดเฉียง
    ctx.fillStyle = "#c96e14";
    ctx.beginPath();
    ctx.moveTo(-20, -72);
    ctx.lineTo(18, -32);
    ctx.lineTo(24, -44);
    ctx.lineTo(-8, -76);
    ctx.closePath();
    ctx.fill();

    // ศีรษะ
    ctx.fillStyle = "#f7c797";
    ctx.strokeStyle = "#7a451b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -94, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ตาและรอยยิ้ม
    ctx.fillStyle = "#2c1a0e";
    ctx.beginPath();
    ctx.arc(7, -96, 2.8, 0, Math.PI * 2);
    ctx.arc(-5, -96, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a3e08";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(2, -88, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // สมุดไทย/ใบลานในมือ
    ctx.fillStyle = "#fff8dc";
    ctx.strokeStyle = "#8b5421";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, -58, 22, 14, 3);
    ctx.fill();
    ctx.stroke();

    // ตัวเรือตามสกินที่เลือก (maad = เรือมาดไม้, sampan = สำปั้นชาดทอง, hong = สุพรรณหงส์ทอง)
    const hullFill = skin === "hong" ? "#e09f1f" : skin === "sampan" ? "#9b1c1c" : "#8c4a1d";
    const hullStroke = skin === "hong" ? "#6b3f07" : skin === "sampan" ? "#450a0a" : "#472108";
    const trimColor = skin === "hong" ? "#fff3a6" : "#ffd15c";

    ctx.fillStyle = hullFill;
    ctx.strokeStyle = hullStroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-98, -22);
    ctx.quadraticCurveTo(-84, 24, -48, 28);
    ctx.lineTo(54, 28);
    ctx.quadraticCurveTo(96, 22, 114, -30);
    ctx.quadraticCurveTo(92, -6, 62, -10);
    ctx.lineTo(-64, -10);
    ctx.quadraticCurveTo(-82, -10, -98, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // หัวเรือสุพรรณหงส์ (เฉพาะสกิน hong)
    if (skin === "hong") {
      ctx.fillStyle = "#ffd43b";
      ctx.strokeStyle = "#7a4508";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(96, -18);
      ctx.quadraticCurveTo(118, -56, 108, -74);
      ctx.quadraticCurveTo(126, -78, 128, -64);
      ctx.quadraticCurveTo(122, -46, 112, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // พู่ห้อยหัวเรือหงส์
      ctx.fillStyle = "#e11d48";
      ctx.beginPath();
      ctx.arc(125, -52, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin === "sampan") {
      // ประทุนหลังคาเรือสำปั้น
      ctx.fillStyle = "#fde68a";
      ctx.strokeStyle = "#7a451b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-44, -22, 26, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }

    // ขอบเรือสีทอง
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-88, -14);
    ctx.quadraticCurveTo(0, -4, 104, -22);
    ctx.stroke();

    // พวงมาลัยหัวเรือ
    ctx.fillStyle = "#ff7eb9";
    ctx.beginPath();
    ctx.arc(100, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd447";
    ctx.beginPath();
    ctx.arc(100, -11, 4, 0, Math.PI * 2);
    ctx.fill();

    // โล่ดอกบัวเรืองแสง (เมื่อเก็บไอเทมโล่ดอกบัว)
    if (hasShield) {
      ctx.strokeStyle = "rgba(255, 126, 185, 0.92)";
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.ellipse(2, -38, 92, 74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // ฟองคลื่นใต้ท้องเรือ
    ctx.strokeStyle = boostGlow ? "rgba(255,240,150,0.92)" : "rgba(255,255,255,0.75)";
    ctx.lineWidth = boostGlow ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(-78, 30);
    ctx.quadraticCurveTo(-20, 36, 40, 30);
    ctx.quadraticCurveTo(75, 26, 94, 32);
    ctx.stroke();

    ctx.restore();
  }

  // วาดอุปสรรค 5 แบบ (หิน, กอผักตบชวา/หญ้า, ขอนไม้, จระเข้, คลื่นเรือสำเภา)
  function drawObstacle(ctx, x, y, type, timeMs) {
    const t = timeMs || 0;
    ctx.save();
    ctx.translate(x, y);
    if (type === "rock") {
      ctx.fillStyle = "#6e6a64";
      ctx.strokeStyle = "#3b3834";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-40, 24);
      ctx.lineTo(-24, -20);
      ctx.lineTo(8, -32);
      ctx.lineTo(36, -8);
      ctx.lineTo(44, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#918c84";
      ctx.beginPath();
      ctx.arc(-8, -10, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "grass") {
      ctx.fillStyle = "#2d8a3e";
      ctx.strokeStyle = "#165423";
      ctx.lineWidth = 3;
      for (let i = -32; i <= 32; i += 14) {
        ctx.beginPath();
        ctx.moveTo(i, 26);
        ctx.quadraticCurveTo(i + 4, -28 + (Math.abs(i) % 3) * 6, i + 16, 26);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#7a4b1f";
      ctx.beginPath();
      ctx.ellipse(0, 26, 40, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "croc") {
      // จระเข้โผล่เหนือน้ำ
      const bob = Math.sin(t / 280) * 3;
      ctx.translate(0, bob);
      ctx.fillStyle = "#2f6e3a";
      ctx.strokeStyle = "#14381b";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 12, 48, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // เกล็ดหลัง
      ctx.fillStyle = "#1f4d27";
      for (let i = -24; i <= 18; i += 14) {
        ctx.beginPath();
        ctx.arc(i, 2, 6, Math.PI, 0);
        ctx.fill();
      }
      // ตาจระเข้
      ctx.fillStyle = "#ffe066";
      ctx.beginPath();
      ctx.arc(-28, -2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(-30, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // ฟันขาว
      ctx.fillStyle = "#fff";
      ctx.fillRect(-44, 12, 5, 6);
      ctx.fillRect(-35, 13, 5, 5);
    } else if (type === "wave") {
      // คลื่นเรือสำเภาซัดสูง
      const sway = Math.sin(t / 220) * 4;
      ctx.translate(0, sway);
      ctx.fillStyle = "#0ea5e9";
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-44, 24);
      ctx.quadraticCurveTo(-22, -32, 10, -22);
      ctx.quadraticCurveTo(28, -14, 14, 0);
      ctx.quadraticCurveTo(36, 4, 46, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-2, -10, 16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#8a4f25";
      ctx.strokeStyle = "#4a260f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-52, -12, 104, 30, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5b2d13";
      ctx.beginPath();
      ctx.arc(-42, 3, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // วาดไอเทมพิเศษในแม่น้ำ (paddle = พายทองเร่งความเร็ว, shield = โล่ดอกบัวกันชน 1 ครั้ง)
  function drawPowerItem(ctx, x, y, kind, timeMs) {
    const pulse = 1 + Math.sin((timeMs || 0) / 220) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    const isPaddle = kind === "paddle";
    ctx.fillStyle = isPaddle ? "#fef08a" : "#fce7f3";
    ctx.strokeStyle = isPaddle ? "#b45309" : "#be185d";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 22px "Noto Sans Thai", Tahoma, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isPaddle ? "⚡" : "🛡️", 0, 1);

    ctx.font = 'bold 11px "Noto Sans Thai", Tahoma, sans-serif';
    ctx.fillStyle = isPaddle ? "#78350f" : "#831843";
    ctx.fillText(isPaddle ? "พายทอง" : "โล่ดอกบัว", 0, 35);
    ctx.restore();
  }

  return {
    lotusDataUri,
    lotusImg,
    getLandmarkDataUri,
    drawPlayerBoat,
    drawObstacle,
    drawPowerItem,
  };
})();
