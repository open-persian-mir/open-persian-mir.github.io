document.addEventListener("DOMContentLoaded", () => {
  let audioCtx = null;

  async function unlockAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx || audioCtx.state === "closed") {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }
    return audioCtx;
  }

  function scheduleTone(ctx, freq, startAt, duration = 0.45, wave = "triangle") {
    if (!ctx || !Number.isFinite(freq) || freq <= 0) return;

    const start = Math.max(ctx.currentTime, startAt);
    const stop = start + duration + 0.05;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = wave === "sine" || wave === "sawtooth" ? wave : "triangle";
    osc.frequency.setValueAtTime(freq, start);

    harm.type = "sine";
    harm.frequency.setValueAtTime(freq * 2, start);
    harmGain.gain.setValueAtTime(wave === "sine" ? 0.04 : 0.14, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.22, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    harm.connect(harmGain);
    harmGain.connect(env);
    env.connect(ctx.destination);

    osc.start(start);
    harm.start(start);
    osc.stop(stop);
    harm.stop(stop);
  }

  // 1. Anatomy Explorer
  document.querySelectorAll(".inst-anatomy-figure").forEach((fig) => {
    const btns = Array.from(fig.querySelectorAll("[data-inst-part]"));
    const panels = Array.from(fig.querySelectorAll("[data-inst-panel]"));

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-inst-part");
        btns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        panels.forEach((p) => {
          p.classList.toggle("is-hidden", p.getAttribute("data-inst-panel") !== id);
        });
      });
    });
  });

  // 2. Tuning / Register / Zone Player
  document.querySelectorAll(".inst-tuning-figure").forEach((fig) => {
    const pills = Array.from(fig.querySelectorAll(".inst-tone-pill"));
    const playAllBtn = fig.querySelector("[data-inst-play-all]");
    const readout = fig.querySelector("[data-inst-readout]");
    let timers = [];

    function clear() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      pills.forEach((p) => p.classList.remove("is-lit"));
    }

    pills.forEach((pill) => {
      pill.addEventListener("click", async () => {
        clear();
        const hz = parseFloat(pill.getAttribute("data-inst-hz") || "0");
        const wave = pill.getAttribute("data-inst-wave") || "triangle";
        const info = pill.getAttribute("data-inst-info") || "";

        pill.classList.add("is-lit");
        if (readout && info) readout.textContent = info;
        timers.push(window.setTimeout(() => pill.classList.remove("is-lit"), 550));

        const ctx = await unlockAudio();
        if (ctx) scheduleTone(ctx, hz, ctx.currentTime + 0.02, 0.52, wave);
      });
    });

    playAllBtn?.addEventListener("click", async () => {
      clear();
      const stepSec = 0.42;
      const durSec = 0.36;

      pills.forEach((pill, i) => {
        const ms = i * stepSec * 1000;
        const info = pill.getAttribute("data-inst-info") || "";
        timers.push(
          window.setTimeout(() => {
            pills.forEach((p) => p.classList.remove("is-lit"));
            pill.classList.add("is-lit");
            if (readout && info) readout.textContent = info;
          }, ms),
          window.setTimeout(() => pill.classList.remove("is-lit"), ms + durSec * 1000)
        );
      });

      const ctx = await unlockAudio();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.02;
      pills.forEach((pill, i) => {
        const hz = parseFloat(pill.getAttribute("data-inst-hz") || "0");
        const wave = pill.getAttribute("data-inst-wave") || "triangle";
        scheduleTone(ctx, hz, t0 + i * stepSec, durSec, wave);
      });
    });
  });
});