// ระบบแสดงผลและส่งออกเกียรติบัตรแบบทางการ (HTML สำหรับพิมพ์ และ Canvas 1600x1050 สำหรับดาวน์โหลด JPG)
window.GameCertificate = (() => {
  function getAssessment(score, maxScore) {
    const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
    const tiers = window.GAME_CONFIG.ASSESSMENT_TIERS || [];
    for (const tier of tiers) {
      if (pct >= tier.minPct) return tier.label;
    }
    return "ปรับปรุง";
  }

  function getThaiDateStr() {
    try {
      return new Intl.DateTimeFormat("th-TH", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());
    } catch (_) {
      return new Date().toLocaleDateString("th-TH");
    }
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function safeFileName(text) {
    return (text || "student")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 80);
  }

  function renderHtml(container, result) {
    const cfg = window.GAME_CONFIG || {};
    const completedAll = result.stagesCleared >= result.totalStages;
    const ribbonText = completedAll
      ? "🎉 สำเร็จภารกิจล่องเรือครบทุกด่าน 🎉"
      : "🚣 บันทึกผลการเดินทางนิราศภูเขาทอง 🚣";
    const dateLine = cfg.SHOW_CERT_DATE !== false ? `ออกให้ ณ วันที่ ${getThaiDateStr()}` : "";

    container.innerHTML = `
      <div class="certEmblem">🏛️ ${escapeHtml(cfg.SCHOOL_NAME || "กลุ่มสาระการเรียนรู้ภาษาไทย")}</div>
      <div class="certRibbon">${ribbonText}</div>
      <div class="certTitle">เกียรติบัตรการเรียนรู้<br>นิราศภูเขาทอง</div>
      <div class="certSub">ขอมอบเกียรติบัตรฉบับนี้ให้แก่</div>
      <div class="certName">${escapeHtml(result.name || "นักเรียน")}</div>
      <div class="certMeta">ห้องเรียน <b>${escapeHtml(result.room || "-")}</b> &nbsp;|&nbsp; เลขที่ <b>${escapeHtml(result.no || "-")}</b></div>
      <div class="certSub">ผ่านภารกิจเรียนรู้เส้นทางวรรณคดี จำนวน <b>${result.stagesCleared}/${result.totalStages}</b> ด่าน • ดอกบัว <b>${result.totalLotusCollected}</b> ดอก${result.timeText ? ` • เวลา <b>${escapeHtml(result.timeText)}</b>` : ""}</div>
      <div class="certBadge">ผลประเมิน: ${escapeHtml(result.assessment)}</div>
      <div class="certScore">คะแนนรวม <b>${result.score}</b> / <b>${result.maxScore}</b> คะแนน (${result.pct}%)</div>
      ${Array.isArray(result.badges) && result.badges.length ? `<div class="certDate" style="font-weight:700;color:#78350f;">🏅 ${escapeHtml(result.badges.slice(0, 4).join("  •  "))}</div>` : ""}
      ${dateLine ? `<div class="certDate">${escapeHtml(dateLine)}</div>` : ""}
      <div class="certSignRow">
        <div class="certSignBox">
          <div class="certSignLine"></div>
          <div class="certTeacher">(${escapeHtml(cfg.TEACHER_NAME || "ครูผู้สอนวิชาภาษาไทย")})</div>
          <div class="certTeacherTitle">${escapeHtml(cfg.TEACHER_TITLE || "ผู้รับรองผลการเรียนรู้")}</div>
        </div>
      </div>
    `;
  }

  function roundRect(g, x, y, w, h, r, fill, stroke) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
    if (fill) g.fill();
    if (stroke) g.stroke();
  }

  function drawCenteredText(g, text, x, y, font, color) {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, x, y);
  }

  function fitCenteredText(g, text, x, y, maxWidth, startSize, color) {
    let size = startSize;
    while (size > 24) {
      g.font = `bold ${size}px Tahoma, "Noto Sans Thai", sans-serif`;
      if (g.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, x, y);
  }

  function downloadJPG(result) {
    const cfg = window.GAME_CONFIG || {};
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1120;
    const g = c.getContext("2d");

    g.fillStyle = "#fffdf4";
    g.fillRect(0, 0, c.width, c.height);
    const bg = g.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, "#fffdf4");
    bg.addColorStop(0.5, "#fff0c7");
    bg.addColorStop(1, "#dff6ff");
    g.fillStyle = bg;
    roundRect(g, 56, 56, 1488, 1008, 40, true, false);

    // วงกลมตกแต่งพื้นหลัง
    g.globalAlpha = 0.65;
    g.fillStyle = "#ffffff";
    [
      [175, 170, 68],
      [1400, 185, 80],
      [230, 930, 88],
      [1360, 910, 100],
    ].forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    });
    g.globalAlpha = 1;

    // กรอบสองชั้น
    g.lineWidth = 12;
    g.strokeStyle = "#8b5421";
    roundRect(g, 56, 56, 1488, 1008, 40, false, true);
    g.lineWidth = 4;
    roundRect(g, 82, 82, 1436, 956, 32, false, true);

    // ตรา/ชื่อโรงเรียนด้านบน
    drawCenteredText(
      g,
      `🏛️ ${cfg.SCHOOL_NAME || "กลุ่มสาระการเรียนรู้ภาษาไทย"}`,
      800,
      130,
      'bold 30px Tahoma, "Noto Sans Thai", sans-serif',
      "#7a451b",
    );

    // ริบบิ้น
    const rib = g.createLinearGradient(460, 165, 1140, 235);
    rib.addColorStop(0, "#ff85b3");
    rib.addColorStop(1, "#ffbe5c");
    g.fillStyle = rib;
    roundRect(g, 460, 168, 680, 72, 36, true, false);
    g.lineWidth = 4;
    g.strokeStyle = "#7a451b";
    roundRect(g, 460, 168, 680, 72, 36, false, true);
    const ribbonLabel =
      result.stagesCleared >= result.totalStages
        ? "🎉 สำเร็จภารกิจล่องเรือครบทุกด่าน 🎉"
        : "🚣 บันทึกผลการเดินทางนิราศภูเขาทอง 🚣";
    drawCenteredText(g, ribbonLabel, 800, 206, 'bold 30px Tahoma, "Noto Sans Thai", sans-serif', "#ffffff");

    drawCenteredText(g, "เกียรติบัตรการเรียนรู้ นิราศภูเขาทอง", 800, 305, 'bold 54px Tahoma, "Noto Sans Thai", sans-serif', "#6b3f16");
    drawCenteredText(g, "ขอมอบเกียรติบัตรฉบับนี้ให้แก่", 800, 382, 'bold 30px Tahoma, "Noto Sans Thai", sans-serif', "#7a451b");

    // ป้ายชื่อผู้เรียน
    g.fillStyle = "rgba(255,255,255,0.8)";
    roundRect(g, 290, 422, 1020, 88, 22, true, false);
    g.strokeStyle = "#ffad42";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(350, 514);
    g.lineTo(1250, 514);
    g.stroke();
    fitCenteredText(g, result.name || "นักเรียน", 800, 468, 940, 48, "#1c1917");

    drawCenteredText(
      g,
      `ห้องเรียน ${result.room || "-"}    เลขที่ ${result.no || "-"}`,
      800,
      572,
      'bold 32px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );
    drawCenteredText(
      g,
      `ผ่านภารกิจ ${result.stagesCleared}/${result.totalStages} ด่าน   •   เก็บดอกบัว ${result.totalLotusCollected} ดอก${result.timeText ? `   •   เวลา ${result.timeText}` : ""}`,
      800,
      628,
      'bold 26px Tahoma, "Noto Sans Thai", sans-serif',
      "#7a451b",
    );

    // ป้ายผลประเมิน
    const badge = g.createLinearGradient(515, 670, 1085, 745);
    badge.addColorStop(0, "#ffd86b");
    badge.addColorStop(1, "#f1a833");
    g.fillStyle = badge;
    roundRect(g, 515, 670, 570, 74, 37, true, false);
    g.strokeStyle = "#7a451b";
    g.lineWidth = 5;
    roundRect(g, 515, 670, 570, 74, 37, false, true);
    drawCenteredText(
      g,
      `ผลประเมิน: ${result.assessment}`,
      800,
      709,
      'bold 38px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );

    drawCenteredText(
      g,
      `คะแนนรวม ${result.score} / ${result.maxScore} คะแนน (${result.pct}%)`,
      800,
      786,
      'bold 32px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );

    if (Array.isArray(result.badges) && result.badges.length) {
      drawCenteredText(
        g,
        `เหรียญตรา: ${result.badges.slice(0, 3).join("  •  ")}`,
        800,
        826,
        'bold 22px Tahoma, "Noto Sans Thai", sans-serif',
        "#92400e",
      );
    }

    if (cfg.SHOW_CERT_DATE !== false) {
      drawCenteredText(
        g,
        `ออกให้ ณ วันที่ ${getThaiDateStr()}`,
        800,
        862,
        '24px Tahoma, "Noto Sans Thai", sans-serif',
        "#7a451b",
      );
    }

    // ช่องลงชื่อคุณครูผู้สอน
    g.strokeStyle = "#7a451b";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(610, 932);
    g.lineTo(990, 932);
    g.stroke();
    drawCenteredText(
      g,
      `(${cfg.TEACHER_NAME || "ครูผู้สอนวิชาภาษาไทย"})`,
      800,
      966,
      'bold 24px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );
    drawCenteredText(
      g,
      cfg.TEACHER_TITLE || "ผู้รับรองผลการเรียนรู้",
      800,
      1002,
      '22px Tahoma, "Noto Sans Thai", sans-serif',
      "#7a451b",
    );

    const a = document.createElement("a");
    a.href = c.toDataURL("image/jpeg", 0.94);
    a.download = `Certificate_นิราศภูเขาทอง_${safeFileName(result.name)}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return {
    getAssessment,
    renderHtml,
    downloadJPG,
  };
})();
