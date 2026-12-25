// ระบบเสียงสังเคราะห์ผ่าน Web Audio API (ไม่ใช้ไฟล์เสียงภายนอก)
window.GameAudio = (() => {
  let ac = null;
  let musicOn = true;
  let fxOn = true;
  let bgmTimer = null;
  let noteIdx = 0;

  // ทำนอง 5 เสียงสไตล์ไทย (Pentatonic: D E F# A B)
  const melody = [293.66, 329.63, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63];

  function ensureContext() {
    if (!ac) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ac = new AudioCtx();
    }
    if (ac && ac.state === "suspended") {
      ac.resume().catch(() => {});
    }
    return ac;
  }

  function playFx(type = "ok") {
    if (!fxOn) return;
    try {
      const ctx = ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      if (type === "boom" || type === "bad") {
        const dur = 0.38;
        const size = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, size, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < size; i++) {
          const fade = 1 - i / size;
          data[i] = (Math.random() * 2 - 1) * fade * fade;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(720, t);
        filter.frequency.exponentialRampToValueAtTime(110, t + dur);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.3, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(t);
        noise.stop(t + dur);

        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(38, t + 0.28);
        og.gain.setValueAtTime(0.16, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(og);
        og.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.33);

        if (navigator.vibrate) navigator.vibrate(70);
        return;
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === "win") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, t);
        osc.frequency.setValueAtTime(659.25, t + 0.12);
        osc.frequency.setValueAtTime(783.99, t + 0.24);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.start(t);
        osc.stop(t + 0.56);
        return;
      }

      const freqMap = { ok: 720, lotus: 960, life: 540, open: 440, jump: 380 };
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqMap[type] || 440, t);
      if (type === "lotus") osc.frequency.linearRampToValueAtTime(1320, t + 0.12);
      if (type === "jump") osc.frequency.linearRampToValueAtTime(560, t + 0.1);
      if (type === "ok") osc.frequency.linearRampToValueAtTime(920, t + 0.14);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.start(t);
      osc.stop(t + 0.3);
    } catch (_) {}
  }

  function startBgm() {
    stopBgm();
    if (!musicOn) return;
    const tick = () => {
      if (!musicOn) return;
      try {
        const ctx = ensureContext();
        if (ctx) {
          const t = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(melody[noteIdx++ % melody.length], t);
          g.gain.setValueAtTime(0.025, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.58);
        }
      } catch (_) {}
      bgmTimer = setTimeout(tick, 680);
    };
    tick();
  }

  function stopBgm() {
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
  }

  function toggleMusic(isGameRunning) {
    musicOn = !musicOn;
    if (musicOn && isGameRunning) startBgm();
    else stopBgm();
    return musicOn;
  }

  function toggleFx() {
    fxOn = !fxOn;
    return fxOn;
  }

  return {
    playFx,
    startBgm,
    stopBgm,
    toggleMusic,
    toggleFx,
    isMusicOn: () => musicOn,
    isFxOn: () => fxOn,
  };
})();
