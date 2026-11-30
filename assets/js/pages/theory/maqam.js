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

  function scheduleTone(ctx, freq, startAt, duration = 0.36, peakGain = 0.2) {
    if (!ctx || !Number.isFinite(freq) || freq <= 0) return;

    const start = Math.max(ctx.currentTime, startAt);
    const stop = start + duration + 0.04;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);

    harm.type = "sine";
    harm.frequency.setValueAtTime(freq * 2, start);
    harmGain.gain.setValueAtTime(0.12, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakGain, start + 0.02);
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

  // 1. Dāngs & Key Degrees Labs
  document.querySelectorAll(".mq-dangs-figure").forEach((fig) => {
    const pills = Array.from(fig.querySelectorAll(".mq-note-pill"));
    const readout = fig.querySelector("[data-mq-readout]");
    const ascBtn = fig.querySelector("[data-mq-play-scale]");
    const descBtn = fig.querySelector("[data-mq-play-desc]");
    let timers = [];

    function clear() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      pills.forEach((p) => p.classList.remove("is-lit"));
    }

    pills.forEach((pill) => {
      pill.addEventListener("click", async () => {
        clear();
        const hz = parseFloat(pill.getAttribute("data-mq-hz") || "0");
        const info = pill.getAttribute("data-mq-note") || "";
        pill.classList.add("is-lit");
        if (readout && info) readout.textContent = info;
        timers.push(window.setTimeout(() => pill.classList.remove("is-lit"), 550));

        const ctx = await unlockAudio();
        if (ctx) scheduleTone(ctx, hz, ctx.currentTime + 0.02, 0.5, 0.21);
      });
    });

    async function playSequence(list) {
      clear();
      const stepSec = 0.38;
      const durSec = 0.32;

      list.forEach((pill, i) => {
        const ms = i * stepSec * 1000;
        timers.push(
          window.setTimeout(() => {
            pills.forEach((p) => p.classList.remove("is-lit"));
            pill.classList.add("is-lit");
          }, ms),
          window.setTimeout(() => pill.classList.remove("is-lit"), ms + durSec * 1000)
        );
      });

      const ctx = await unlockAudio();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.02;
      list.forEach((pill, i) => {
        const hz = parseFloat(pill.getAttribute("data-mq-hz") || "0");
        scheduleTone(ctx, hz, t0 + i * stepSec, durSec, 0.2);
      });
    }

    ascBtn?.addEventListener("click", () => playSequence(pills));
    descBtn?.addEventListener("click", () => playSequence([...pills].reverse()));
  });

  // 2. Melodic Contour Players
  document.querySelectorAll(".mq-contour-figure").forEach((fig) => {
    const readout = fig.querySelector("[data-mq-contour-readout]");
    let timers = [];
    let activeBtn = null;

    function clear() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      fig.querySelectorAll(".mq-c-pill.is-lit").forEach((p) => p.classList.remove("is-lit"));
      if (activeBtn) {
        activeBtn.classList.remove("is-playing");
        activeBtn = null;
      }
    }

    fig.querySelectorAll(".mq-contour-row").forEach((row) => {
      const btn = row.querySelector("[data-mq-play-contour]");
      const pills = Array.from(row.querySelectorAll(".mq-c-pill"));
      const desc = row.getAttribute("data-mq-desc") || "";
      const freqs = (row.getAttribute("data-mq-freqs") || "")
        .split(",")
        .map((n) => parseFloat(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
      const durs = (row.getAttribute("data-mq-durs") || "")
        .split(",")
        .map((n) => parseFloat(n.trim()));

      if (!btn || freqs.length === 0) return;

      btn.addEventListener("click", async () => {
        clear();
        activeBtn = btn;
        btn.classList.add("is-playing");
        if (readout && desc) readout.textContent = desc;

        let offsetSec = 0;
        const plan = freqs.map((hz, idx) => {
          const dur = Number.isFinite(durs[idx]) && durs[idx] > 0 ? durs[idx] : 0.36;
          const start = offsetSec;
          offsetSec += dur;
          return { hz, dur, start, idx };
        });

        plan.forEach((s) => {
          timers.push(
            window.setTimeout(() => {
              pills.forEach((p) => p.classList.remove("is-lit"));
              pills[s.idx]?.classList.add("is-lit");
            }, s.start * 1000),
            window.setTimeout(() => pills[s.idx]?.classList.remove("is-lit"), (s.start + s.dur * 0.88) * 1000)
          );
        });

        timers.push(
          window.setTimeout(() => {
            btn.classList.remove("is-playing");
            if (activeBtn === btn) activeBtn = null;
          }, offsetSec * 1000)
        );

        const ctx = await unlockAudio();
        if (!ctx) return;
        const t0 = ctx.currentTime + 0.02;
        plan.forEach((s) => scheduleTone(ctx, s.hz, t0 + s.start, s.dur * 0.88, 0.2));
      });
    });
  });

  // 3. Transposition Base Players
  document.querySelectorAll(".mq-transposer-figure").forEach((fig) => {
    const baseBtns = Array.from(fig.querySelectorAll("[data-mq-base-shift]"));
    const playBtn = fig.querySelector("[data-mq-play-transposed]");
    const readout = fig.querySelector("[data-mq-transposer-readout]");
    let currentShift = parseFloat(baseBtns[0]?.getAttribute("data-mq-base-shift") || "0");

    baseBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        baseBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentShift = parseFloat(btn.getAttribute("data-mq-base-shift") || "0");
        const note = btn.getAttribute("data-mq-base-note") || "";
        const tuning = btn.getAttribute("data-mq-base-tuning") || "";
        if (readout) {
          readout.innerHTML = tuning ? `${note} · <strong>Tār Tuning:</strong> ${tuning}` : note;
        }
      });
    });

    playBtn?.addEventListener("click", async () => {
      const baseFreqs = (playBtn.getAttribute("data-base-freqs") || "")
        .split(",")
        .map((n) => parseFloat(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
      const ratio = Math.pow(2, currentShift / 12);

      const ctx = await unlockAudio();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.02;
      baseFreqs.forEach((f, idx) => scheduleTone(ctx, f * ratio, t0 + idx * 0.34, 0.28, 0.2));
    });
  });
});