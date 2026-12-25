// ระบบแสดงผลและส่งออกเกียรติบัตร (HTML สำหรับพิมพ์ และ Canvas 1600x1050 สำหรับดาวน์โหลด JPG)
window.GameCertificate = (() => {
  function getAssessment(score, maxScore) {
    const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
    const tiers = window.GAME_CONFIG.ASSESSMENT_TIERS || [];
    for (const tier of tiers) {
      if (pct >= tier.minPct) return tier.label;
    }
    return "ปรับปรุง";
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
    const completedAll = result.stagesCleared >= result.totalStages;
    const ribbonText = completedAll
      ? "🎉 สำเร็จภารกิจล่องเรือครบทุกด่าน 🎉"
      : "🚣 บันทึกผลการเดินทางนิราศภูเขาทอง 🚣";

    container.innerHTML = `
      <div class="certRibbon">${ribbonText}</div>
      <div class="certTitle">เกียรติบัตรการเรียนรู้<br>นิราศภูเขาทอง</div>
      <div class="certSub">ขอมอบเกียรติบัตรฉบับนี้ให้แก่</div>
      <div class="certName">${escapeHtml(result.name || "นักเรียน")}</div>
      <div class="certMeta">ห้องเรียน <b>${escapeHtml(result.room || "-")}</b> &nbsp;|&nbsp; เลขที่ <b>${escapeHtml(result.no || "-")}</b></div>
      <div class="certSub">ผ่านภารกิจเรียนรู้เส้นทางวรรณคดี จำนวน <b>${result.stagesCleared}/${result.totalStages}</b> ด่าน • ดอกบัว <b>${result.totalLotusCollected}</b> ดอก</div>
      <div class="certBadge">ผลประเมิน: ${escapeHtml(result.assessment)}</div>
      <div class="certScore">คะแนนรวม <b>${result.score}</b> / <b>${result.maxScore}</b> คะแนน (${result.pct}%)</div>
      <div class="certOrg">${escapeHtml(window.GAME_CONFIG.CERT_ORG || "")}</div>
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
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1050;
    const g = c.getContext("2d");

    // พื้นหลังสีครีมทอง-ฟ้าอ่อน
    g.fillStyle = "#fffdf4";
    g.fillRect(0, 0, c.width, c.height);
    const bg = g.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, "#fffdf4");
    bg.addColorStop(0.5, "#fff0c7");
    bg.addColorStop(1, "#dff6ff");
    g.fillStyle = bg;
    roundRect(g, 64, 64, 1472, 922, 40, true, false);

    // วงกลมตกแต่งพื้นหลัง
    g.globalAlpha = 0.65;
    g.fillStyle = "#ffffff";
    [
      [175, 170, 68],
      [1400, 185, 80],
      [230, 875, 88],
      [1360, 850, 100],
    ].forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    });
    g.globalAlpha = 1;

    // กรอบสองชั้น
    g.lineWidth = 12;
    g.strokeStyle = "#8b5421";
    roundRect(g, 64, 64, 1472, 922, 40, false, true);
    g.lineWidth = 4;
    roundRect(g, 90, 90, 1420, 870, 32, false, true);

    // ริบบิ้นด้านบน
    const rib = g.createLinearGradient(480, 118, 1120, 206);
    rib.addColorStop(0, "#ff85b3");
    rib.addColorStop(1, "#ffbe5c");
    g.fillStyle = rib;
    roundRect(g, 460, 118, 680, 84, 42, true, false);
    g.lineWidth = 5;
    g.strokeStyle = "#7a451b";
    roundRect(g, 460, 118, 680, 84, 42, false, true);
    const ribbonLabel =
      result.stagesCleared >= result.totalStages
        ? "🎉 สำเร็จภารกิจล่องเรือครบทุกด่าน 🎉"
        : "🚣 บันทึกผลการเดินทางนิราศภูเขาทอง 🚣";
    drawCenteredText(g, ribbonLabel, 800, 162, 'bold 34px Tahoma, "Noto Sans Thai", sans-serif', "#ffffff");

    drawCenteredText(g, "เกียรติบัตรการเรียนรู้", 800, 285, 'bold 58px Tahoma, "Noto Sans Thai", sans-serif', "#6b3f16");
    drawCenteredText(g, "นิราศภูเขาทอง", 800, 358, 'bold 56px Tahoma, "Noto Sans Thai", sans-serif', "#6b3f16");
    drawCenteredText(g, "ขอมอบเกียรติบัตรฉบับนี้ให้แก่", 800, 434, 'bold 32px Tahoma, "Noto Sans Thai", sans-serif', "#7a451b");

    // ป้ายชื่อผู้เรียน
    g.fillStyle = "rgba(255,255,255,0.78)";
    roundRect(g, 290, 474, 1020, 92, 24, true, false);
    g.strokeStyle = "#ffad42";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(350, 572);
    g.lineTo(1250, 572);
    g.stroke();
    fitCenteredText(g, result.name || "นักเรียน", 800, 524, 940, 50, "#1c1917");

    drawCenteredText(
      g,
      `ห้องเรียน ${result.room || "-"}    เลขที่ ${result.no || "-"}`,
      800,
      638,
      'bold 34px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );
    drawCenteredText(
      g,
      `ผ่านภารกิจ ${result.stagesCleared}/${result.totalStages} ด่าน   •   เก็บดอกบัว ${result.totalLotusCollected} ดอก`,
      800,
      700,
      'bold 28px Tahoma, "Noto Sans Thai", sans-serif',
      "#7a451b",
    );

    // ป้ายผลประเมิน
    const badge = g.createLinearGradient(515, 745, 1085, 825);
    badge.addColorStop(0, "#ffd86b");
    badge.addColorStop(1, "#f1a833");
    g.fillStyle = badge;
    roundRect(g, 515, 745, 570, 80, 40, true, false);
    g.strokeStyle = "#7a451b";
    g.lineWidth = 5;
    roundRect(g, 515, 745, 570, 80, 40, false, true);
    drawCenteredText(
      g,
      `ผลประเมิน: ${result.assessment}`,
      800,
      787,
      'bold 40px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );

    drawCenteredText(
      g,
      `คะแนนรวม ${result.score} / ${result.maxScore} คะแนน (${result.pct}%)`,
      800,
      878,
      'bold 34px Tahoma, "Noto Sans Thai", sans-serif',
      "#3b220d",
    );
    drawCenteredText(
      g,
      window.GAME_CONFIG.CERT_ORG || "",
      800,
      938,
      '24px Tahoma, "Noto Sans Thai", sans-serif',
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
