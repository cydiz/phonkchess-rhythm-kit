(() => {
  const BEAT_MS = 500; // 120 BPM
  const TOLERANCE_BEATS = 0.22; // ±110 ms
  const FILES = "abcdefgh";
  const PIECE_GLYPHS = { N: "♘", B: "♗", R: "♖", Q: "♕", P: "♙", p: "♟" };

  // --- 120 BPM Beat Trainer ---
  const bars = [...document.querySelectorAll("#beatBars .bar")];
  const streakVal = document.getElementById("streakVal");
  const bestVal = document.getElementById("bestVal");
  const offsetVal = document.getElementById("offsetVal");
  const accVal = document.getElementById("accVal");
  const statusBadge = document.getElementById("statusBadge");
  const togglePulseBtn = document.getElementById("togglePulseBtn");
  const tapMoveBtn = document.getElementById("tapMoveBtn");
  const undoTapBtn = document.getElementById("undoTapBtn");
  const audioToggleBtn = document.getElementById("audioToggleBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const tapLog = document.getElementById("tapLog");

  let running = false;
  let startTime = 0;
  let rafId = 0;
  let lastBeatIndex = -1;
  let synthOn = false;
  let audioCtx = null;

  let streak = 0;
  let best = 0;
  let historyStack = [];
  let entries = [];

  function playSynthClick(accent) {
    if (!synthOn) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.value = accent ? 660 : 440;
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    } catch {
      // Ignore Web Audio restrictions cleanly
    }
  }

  function tick() {
    if (!running) return;
    const elapsed = performance.now() - startTime;
    const beatIdx = Math.floor(elapsed / BEAT_MS);
    if (beatIdx !== lastBeatIndex) {
      lastBeatIndex = beatIdx;
      const activeBar = beatIdx % 4;
      bars.forEach((el, i) => el.classList.toggle("active", i === activeBar));
      playSynthClick(activeBar === 0);
    }
    rafId = requestAnimationFrame(tick);
  }

  function updateStats() {
    const moves = entries.filter((e) => e.action === "move");
    const hits = moves.filter((e) => e.onBeat).length;
    const acc = moves.length ? Math.round((hits / moves.length) * 1000) / 10 : 0;
    streakVal.textContent = `×${streak}`;
    bestVal.textContent = `×${best}`;
    accVal.textContent = `${acc}%`;
    undoTapBtn.disabled = historyStack.length === 0;
    exportCsvBtn.disabled = entries.length === 0;

    if (entries.length === 0) {
      tapLog.textContent = "No moves logged yet.";
    } else {
      tapLog.textContent = entries
        .slice(-8)
        .reverse()
        .map((e) =>
          e.action === "undo"
            ? `#${e.step} UNDO → streak restored to ×${e.streakAfter}`
            : `#${e.step} ${e.onBeat ? "ON BEAT" : "OFF BEAT"} (${e.offsetMs >= 0 ? "+" : ""}${e.offsetMs} ms) → ×${e.streakAfter}`
        )
        .join("\n");
    }
  }

  function recordTap() {
    if (!running) return;
    const elapsed = performance.now() - startTime;
    const b = elapsed / BEAT_MS;
    const nearest = Math.round(b);
    const diffBeats = b - nearest;
    const onBeat = Math.abs(diffBeats) <= TOLERANCE_BEATS + 1e-9;
    const offsetMs = Math.round(diffBeats * BEAT_MS);

    historyStack.push(streak);
    streak = onBeat ? streak + 1 : 0;
    if (streak > best) best = streak;

    entries.push({
      step: entries.length + 1,
      action: "move",
      timeMs: Math.round(elapsed),
      offsetMs,
      onBeat,
      streakAfter: streak
    });

    offsetVal.textContent = `${offsetMs >= 0 ? "+" : ""}${offsetMs} ms`;
    statusBadge.textContent = onBeat
      ? `On beat! (${offsetMs >= 0 ? "+" : ""}${offsetMs} ms) — Streak ×${streak}`
      : `Off beat (${offsetMs >= 0 ? "+" : ""}${offsetMs} ms) — Streak reset to ×0`;
    statusBadge.className = `status-badge ${onBeat ? "hit" : "miss"}`;
    updateStats();
  }

  togglePulseBtn.addEventListener("click", () => {
    running = !running;
    if (running) {
      startTime = performance.now();
      lastBeatIndex = -1;
      togglePulseBtn.textContent = "Stop Pulse";
      tapMoveBtn.disabled = false;
      statusBadge.textContent = "Pulse running at 120 BPM — tap Complete Move on bar switch";
      statusBadge.className = "status-badge";
      tick();
    } else {
      cancelAnimationFrame(rafId);
      bars.forEach((el) => el.classList.remove("active"));
      togglePulseBtn.textContent = "Start Pulse";
      tapMoveBtn.disabled = true;
    }
  });

  tapMoveBtn.addEventListener("click", recordTap);

  undoTapBtn.addEventListener("click", () => {
    if (!historyStack.length) return;
    streak = historyStack.pop();
    entries.push({
      step: entries.length + 1,
      action: "undo",
      timeMs: "",
      offsetMs: "",
      onBeat: "",
      streakAfter: streak
    });
    statusBadge.textContent = `Undo applied — streak restored to ×${streak}`;
    statusBadge.className = "status-badge";
    updateStats();
  });

  audioToggleBtn.addEventListener("click", () => {
    synthOn = !synthOn;
    audioToggleBtn.setAttribute("aria-pressed", String(synthOn));
    audioToggleBtn.textContent = `Synth Click: ${synthOn ? "On" : "Off"}`;
  });

  exportCsvBtn.addEventListener("click", () => {
    const header = "step,action,time_ms,offset_ms,on_beat,streak_after";
    const rows = entries.map((e) =>
      [e.step, e.action, e.timeMs, e.offsetMs, e.onBeat, e.streakAfter].join(",")
    );
    const csv = `${header}\n${rows.join("\n")}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "phonkchess-beat-session.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && running && !["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      recordTap();
    }
  });

  // --- 8x8 Fork Geometry Explorer ---
  const boardGrid = document.getElementById("boardGrid");
  const pieceSelect = document.getElementById("pieceSelect");
  const clickModeSelect = document.getElementById("clickModeSelect");
  const forkSummary = document.getElementById("forkSummary");

  let piece = "N";
  let attackerSq = "c7";
  let targetSqs = new Set(["e8", "a8"]);

  function parseSq(sq) {
    return { f: FILES.indexOf(sq[0]), r: Number(sq[1]) - 1 };
  }

  function attacks(p, fromSq, toSq) {
    if (fromSq === toSq) return false;
    const a = parseSq(fromSq);
    const b = parseSq(toSq);
    const df = b.f - a.f;
    const dr = b.r - a.r;
    const adf = Math.abs(df);
    const adr = Math.abs(dr);
    if (p === "N") return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
    if (p === "B") return adf === adr;
    if (p === "R") return adf === 0 || adr === 0;
    if (p === "Q") return adf === adr || adf === 0 || adr === 0;
    if (p === "P") return adf === 1 && dr === 1;
    if (p === "p") return adf === 1 && dr === -1;
    return false;
  }

  function renderBoard() {
    boardGrid.innerHTML = "";
    const hitTargets = [];
    for (let rank = 7; rank >= 0; rank--) {
      for (let file = 0; file < 8; file++) {
        const sq = `${FILES[file]}${rank + 1}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `sq ${(file + rank) % 2 === 0 ? "dark" : "light"}`;
        btn.dataset.sq = sq;
        btn.setAttribute("aria-label", sq);

        const isAttacker = sq === attackerSq;
        const isTarget = targetSqs.has(sq);
        const isAttacked = attacks(piece, attackerSq, sq);

        if (isAttacker) btn.classList.add("attacker");
        if (isTarget) btn.classList.add("target");
        if (isAttacked) btn.classList.add("attacked");
        if (isTarget && isAttacked) hitTargets.push(sq);

        btn.innerHTML = `<span class="coord">${sq}</span>${isAttacker ? PIECE_GLYPHS[piece] : isTarget ? "★" : ""}`;
        btn.addEventListener("click", (ev) => {
          if (ev.shiftKey || clickModeSelect.value === "target") {
            if (sq !== attackerSq) {
              if (targetSqs.has(sq)) targetSqs.delete(sq);
              else targetSqs.add(sq);
            }
          } else {
            attackerSq = sq;
            targetSqs.delete(sq);
          }
          renderBoard();
        });
        boardGrid.appendChild(btn);
      }
    }

    const isFork = hitTargets.length >= 2;
    forkSummary.innerHTML = isFork
      ? `<strong>HIGHLIGHT: FORK!</strong> Piece <code>${piece}</code> on <code>${attackerSq}</code> simultaneously attacks <strong>${hitTargets.join(", ")}</strong> (${hitTargets.length} targets).`
      : `<strong>No fork yet.</strong> Piece <code>${piece}</code> on <code>${attackerSq}</code> currently attacks ${hitTargets.length} marked target(s): <code>${hitTargets.join(", ") || "none"}</code>. Mark at least 2 attacked squares to verify a FORK.`;
  }

  pieceSelect.addEventListener("change", () => {
    piece = pieceSelect.value;
    renderBoard();
  });

  document.getElementById("presetKnightBtn").addEventListener("click", () => {
    piece = "N";
    pieceSelect.value = "N";
    attackerSq = "c7";
    targetSqs = new Set(["e8", "a8"]);
    renderBoard();
  });

  document.getElementById("presetItalianBtn").addEventListener("click", () => {
    piece = "B";
    pieceSelect.value = "B";
    attackerSq = "f7";
    targetSqs = new Set(["e8", "g8"]);
    renderBoard();
  });

  document.getElementById("presetPawnBtn").addEventListener("click", () => {
    piece = "P";
    pieceSelect.value = "P";
    attackerSq = "d4";
    targetSqs = new Set(["c5", "e5"]);
    renderBoard();
  });

  renderBoard();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
