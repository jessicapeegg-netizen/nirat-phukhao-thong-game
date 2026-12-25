// ระบบอ่านออกเสียงบทกลอนภาษาไทยผ่าน Web Speech API (รองรับเบราว์เซอร์สมัยใหม่)
window.GameSpeech = (() => {
  function isSupported() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  function stop() {
    if (isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function speak(text, onState) {
    if (!isSupported()) {
      if (onState) onState("unsupported");
      return false;
    }
    stop();
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return false;

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "th-TH";
    utter.rate = 0.92;
    utter.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const thaiVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("th"));
    if (thaiVoice) utter.voice = thaiVoice;

    utter.onstart = () => {
      if (onState) onState("speaking");
    };
    utter.onend = () => {
      if (onState) onState("idle");
    };
    utter.onerror = () => {
      if (onState) onState("idle");
    };

    window.speechSynthesis.speak(utter);
    return true;
  }

  return {
    isSupported,
    speak,
    stop,
  };
})();
