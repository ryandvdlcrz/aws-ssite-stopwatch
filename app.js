(() => {
  "use strict";

  const TARGET_CENTISECONDS = 500; // 5.00 seconds exact
  const CLOSE_THRESHOLD_CS = 25;   // within ±0.25s counts as "so close"

  const dialEl = document.getElementById("dial");
  const ticksGroup = document.getElementById("dialTicks");
  const statusLabelEl = document.getElementById("statusLabel");
  const timeReadoutEl = document.getElementById("timeReadout");
  const unitLabelEl = document.getElementById("unitLabel");
  const actionBtn = document.getElementById("actionBtn");
  const infoCardEl = document.getElementById("infoCard");
  const cardTitleEl = document.getElementById("cardTitle");
  const cardBodyEl = document.getElementById("cardBody");
  const cardNoteEl = document.getElementById("cardNote");
  const confettiCanvas = document.getElementById("confettiCanvas");

  /** @type {"idle" | "running" | "win" | "miss"} */
  let gameState = "idle";
  let startTimeMs = 0;
  let audioCtx = null;
  let confettiFrameId = null;

  /**
   * Draw 60 radial dial ticks matching the stopwatch face.
   */
  function renderDialTicks() {
    const svgNS = "http://www.w3.org/2000/svg";
    const cx = 150;
    const cy = 150;
    const outerRadius = 136;

    for (let i = 0; i < 60; i++) {
      const isMajor = i % 5 === 0;
      const innerRadius = isMajor ? 124 : 130;
      const angle = ((i * 6 - 90) * Math.PI) / 180;

      const x1 = cx + innerRadius * Math.cos(angle);
      const y1 = cy + innerRadius * Math.sin(angle);
      const x2 = cx + outerRadius * Math.cos(angle);
      const y2 = cy + outerRadius * Math.sin(angle);

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", x1.toFixed(2));
      line.setAttribute("y1", y1.toFixed(2));
      line.setAttribute("x2", x2.toFixed(2));
      line.setAttribute("y2", y2.toFixed(2));
      line.setAttribute("stroke-width", isMajor ? "2.2" : "1.4");
      line.setAttribute(
        "class",
        isMajor ? "dial-tick dial-tick--major" : "dial-tick"
      );
      ticksGroup.appendChild(line);
    }
  }

  /**
   * Format centiseconds as SS.CC (e.g. 500 -> "05.00").
   */
  function formatCentiseconds(totalCs) {
    const clamped = Math.max(0, totalCs);
    const seconds = Math.floor(clamped / 100);
    const centiseconds = clamped % 100;
    return `${String(seconds).padStart(2, "0")}.${String(centiseconds).padStart(
      2,
      "0"
    )}`;
  }

  /**
   * Play lightweight synthesized audio feedback via Web Audio API.
   */
  function playTone(type) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      if (type === "start" || type === "stop") {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(type === "start" ? 660 : 520, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === "win") {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          const offset = now + idx * 0.075;
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, offset);
          gain.gain.setValueAtTime(0.001, offset);
          gain.gain.linearRampToValueAtTime(0.11, offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, offset + 0.35);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(offset);
          osc.stop(offset + 0.36);
        });
      }
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  /**
   * Launch a brief celebratory confetti burst on a 05.00 win.
   */
  function triggerConfetti() {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext("2d");
    if (!ctx) return;

    if (confettiFrameId) {
      cancelAnimationFrame(confettiFrameId);
    }

    const dpr = window.devicePixelRatio || 1;
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ["#ff9900", "#22c55e", "#38bdf8", "#facc15", "#ffffff"];
    const particles = Array.from({ length: 80 }, () => ({
      x: window.innerWidth * (0.2 + Math.random() * 0.6),
      y: window.innerHeight * 0.38,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 11 - 4,
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      alpha: 1,
    }));

    function frame() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = false;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.vx *= 0.99;
        p.rotation += p.vr;
        p.alpha -= 0.012;

        if (p.alpha > 0 && p.y < window.innerHeight + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      }

      if (alive) {
        confettiFrameId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        confettiFrameId = null;
      }
    }

    confettiFrameId = requestAnimationFrame(frame);
  }

  function clearConfetti() {
    if (confettiFrameId) {
      cancelAnimationFrame(confettiFrameId);
      confettiFrameId = null;
    }
    if (confettiCanvas) {
      const ctx = confettiCanvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      }
    }
  }

  function setIdleState() {
    gameState = "idle";
    clearConfetti();

    dialEl.dataset.state = "idle";
    dialEl.classList.remove("is-close");
    statusLabelEl.textContent = "READY TO PLAY";
    timeReadoutEl.textContent = "00.00";
    unitLabelEl.textContent = "SECONDS";

    actionBtn.dataset.state = "idle";
    actionBtn.textContent = "Start challenge";

    infoCardEl.dataset.state = "idle";
    cardTitleEl.textContent = "One timer. One perfect moment.";
    cardBodyEl.innerHTML =
      "Tap Start to begin, then tap Stop.<br />Land on 05.00 seconds to win.";
    cardNoteEl.textContent = "Only 05.00 wins. No laps. No pause.";
  }

  function startChallenge() {
    clearConfetti();
    gameState = "running";
    startTimeMs = performance.now();

    dialEl.dataset.state = "running";
    dialEl.classList.remove("is-close");
    statusLabelEl.textContent = "TIMER HIDDEN";
    timeReadoutEl.textContent = "--.--";
    unitLabelEl.textContent = "TAP STOP AT 05.00";

    actionBtn.dataset.state = "running";
    actionBtn.textContent = "Stop";

    infoCardEl.dataset.state = "running";
    cardTitleEl.textContent = "Clock is running blindly.";
    cardBodyEl.textContent =
      "Count in your head and tap Stop when you hit 5.00 seconds.";
    cardNoteEl.textContent = "Time stays hidden until you tap Stop.";

    playTone("start");
  }

  function stopChallenge() {
    const elapsedMs = performance.now() - startTimeMs;
    const totalCs = Math.round(elapsedMs / 10);
    const formattedTime = formatCentiseconds(totalCs);
    const diffCs = totalCs - TARGET_CENTISECONDS;

    // Reveal the exact stopped time only after Stop is pressed
    timeReadoutEl.textContent = formattedTime;
    unitLabelEl.textContent = "SECONDS";

    if (diffCs === 0) {
      gameState = "win";
      dialEl.dataset.state = "win";
      dialEl.classList.remove("is-close");
      statusLabelEl.textContent = "EXACT MATCH!";

      actionBtn.dataset.state = "win";
      actionBtn.textContent = "Play again";

      infoCardEl.dataset.state = "win";
      cardTitleEl.textContent = "Perfect timing! You hit 05.00s.";
      cardBodyEl.textContent =
        "Dead-on 5.00 seconds. Incredible internal clock.";
      cardNoteEl.textContent = "Winner! Tap Play again for the next player.";

      playTone("win");
      triggerConfetti();
      return;
    }

    gameState = "miss";
    const absDiffCs = Math.abs(diffCs);
    const isClose = absDiffCs <= CLOSE_THRESHOLD_CS;
    const diffFormatted = (absDiffCs / 100).toFixed(2);
    const direction = diffCs < 0 ? "too early" : "too late";

    dialEl.dataset.state = "miss";
    dialEl.classList.toggle("is-close", isClose);
    statusLabelEl.textContent = isClose ? "SO CLOSE!" : "TIME STOPPED";

    actionBtn.dataset.state = "miss";
    actionBtn.textContent = "Try again";

    infoCardEl.dataset.state = "miss";
    cardTitleEl.textContent = isClose
      ? `Almost! Off by ${diffFormatted}s.`
      : `Stopped at ${formattedTime}s.`;
    cardBodyEl.textContent = `You were ${diffFormatted} seconds ${direction}. Target is 05.00s.`;
    cardNoteEl.textContent = "Only 05.00 wins. No laps. No pause.";

    playTone("stop");
  }

  function handleAction() {
    if (gameState === "idle") {
      startChallenge();
    } else if (gameState === "running") {
      stopChallenge();
    } else {
      setIdleState();
    }
  }

  let handledByPointer = false;
  let handledByKey = false;

  // Trigger immediately on pointerdown for zero release-delay precision
  actionBtn.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    handledByPointer = true;
    setTimeout(() => {
      handledByPointer = false;
    }, 400);
    event.preventDefault();
    actionBtn.focus({ preventScroll: true });
    handleAction();
  });

  // Fallback for assistive tech / programmatic clicks
  actionBtn.addEventListener("click", () => {
    if (handledByPointer) {
      handledByPointer = false;
      return;
    }
    if (handledByKey) {
      handledByKey = false;
      return;
    }
    handleAction();
  });

  // Keyboard support (Space globally, Enter when button is focused)
  document.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const isSpace = event.key === " ";
    const isEnterOnBtn =
      event.key === "Enter" && document.activeElement === actionBtn;
    if (!isSpace && !isEnterOnBtn) return;

    event.preventDefault();
    handledByKey = true;
    setTimeout(() => {
      handledByKey = false;
    }, 400);
    handleAction();
  });

  renderDialTicks();
  setIdleState();
})();
