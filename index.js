export const BPM = 120;
export const BEAT_MS = 60000 / BPM; // 500 ms per beat
export const ON_BEAT_TOLERANCE_BEATS = 0.22;
export const ON_BEAT_TOLERANCE_MS = Math.round(BEAT_MS * ON_BEAT_TOLERANCE_BEATS); // 110 ms
export const BEAT_BARS = 4;

const FILES = "abcdefgh";
const VALID_PIECES = new Set(["N", "B", "R", "Q", "K", "P", "p"]);
const VALID_MODES = new Set(["bot", "two-players"]);
const VALID_HIGHLIGHTS = new Set(["FORK", "CHECK", "CHECKMATE"]);

export function parseSquare(square) {
  if (typeof square !== "string" || !/^[a-h][1-8]$/.test(square)) {
    throw new RangeError(`Invalid chess square "${square}". Expected algebraic notation a1-h8.`);
  }
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]) - 1; // 0 = rank 1, 7 = rank 8
  return { file, rank, square };
}

export function formatSquare(file, rank) {
  if (!Number.isInteger(file) || !Number.isInteger(rank) || file < 0 || file > 7 || rank < 0 || rank > 7) {
    throw new RangeError(`Square coordinates out of range: (${file}, ${rank})`);
  }
  return `${FILES[file]}${rank + 1}`;
}

/**
 * Evaluates a tap/move completion timestamp against Phonk Chess's 120 BPM pulse.
 * Matches the verified 0.22-beat tolerance (±110 ms at 120 BPM) around each beat.
 */
export function evaluateBeatTiming(timestampMs, bpm = BPM) {
  if (typeof timestampMs !== "number" || !Number.isFinite(timestampMs) || timestampMs < 0) {
    throw new RangeError("timestampMs must be a finite non-negative number.");
  }
  if (typeof bpm !== "number" || !Number.isFinite(bpm) || bpm <= 0) {
    throw new RangeError("bpm must be a finite positive number.");
  }
  const beatMs = 60000 / bpm;
  const beatPosition = timestampMs / beatMs;
  const nearestBeat = Math.round(beatPosition);
  const offsetBeats = beatPosition - nearestBeat;
  const absBeatError = Math.abs(offsetBeats);
  // Guard against IEEE-754 floating-point drift at the exact 0.22 boundary (e.g. 610ms / 500ms = 1.2200000000000002)
  const onBeat = absBeatError <= ON_BEAT_TOLERANCE_BEATS + 1e-9;
  const offsetMs = Math.round(offsetBeats * beatMs * 100) / 100;
  const barIndex = (Math.floor(beatPosition) % BEAT_BARS) + 1;

  return {
    timestampMs,
    bpm,
    beatMs,
    beatPosition: Math.round(beatPosition * 10000) / 10000,
    nearestBeat,
    offsetMs,
    absBeatError: Math.round(absBeatError * 10000) / 10000,
    toleranceMs: Math.round(beatMs * ON_BEAT_TOLERANCE_BEATS * 100) / 100,
    barIndex,
    onBeat,
    label: onBeat ? "On beat!" : "Off beat"
  };
}

/**
 * Simulates a sequence of Phonk Chess moves and Undo actions, reproducing
 * exact streak tracking and Undo streak restoration.
 */
export function simulateStreak(events, options = {}) {
  if (!Array.isArray(events)) {
    throw new TypeError("events must be an array.");
  }
  const mode = options.mode ?? "bot";
  const bpm = options.bpm ?? BPM;
  if (!VALID_MODES.has(mode)) {
    throw new RangeError(`Invalid mode "${mode}". Use "bot" or "two-players".`);
  }
  if (typeof bpm !== "number" || !Number.isFinite(bpm) || bpm <= 0) {
    throw new RangeError("bpm must be a finite positive number.");
  }

  let currentStreak = 0;
  let maxStreak = 0;
  let onBeatCount = 0;
  let offBeatCount = 0;
  let undoCount = 0;
  const highlightCounts = { FORK: 0, CHECK: 0, CHECKMATE: 0 };
  const historyStack = [];
  const log = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (!ev || typeof ev !== "object") {
      throw new TypeError(`Event at index ${i} must be an object.`);
    }

    if (ev.undo === true) {
      undoCount += 1;
      if (historyStack.length > 0) {
        const prev = historyStack.pop();
        currentStreak = prev.streakBefore;
      }
      log.push({
        step: i + 1,
        action: "undo",
        san: null,
        timeMs: null,
        offsetMs: null,
        onBeat: null,
        streakAfter: currentStreak,
        highlight: null
      });
      continue;
    }

    const timing = evaluateBeatTiming(ev.timeMs, bpm);
    const san = typeof ev.san === "string" && ev.san.trim() ? ev.san.trim() : `Move ${i + 1}`;
    const highlight = ev.highlight == null ? null : String(ev.highlight).toUpperCase();
    if (highlight !== null && !VALID_HIGHLIGHTS.has(highlight)) {
      throw new RangeError(`Invalid highlight "${ev.highlight}" at index ${i}. Use FORK, CHECK, CHECKMATE, or null.`);
    }

    historyStack.push({ streakBefore: currentStreak });
    if (timing.onBeat) {
      currentStreak += 1;
      onBeatCount += 1;
    } else {
      currentStreak = 0;
      offBeatCount += 1;
    }
    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
    }
    if (highlight) {
      highlightCounts[highlight] += 1;
    }

    log.push({
      step: i + 1,
      action: "move",
      san,
      timeMs: timing.timestampMs,
      offsetMs: timing.offsetMs,
      onBeat: timing.onBeat,
      streakAfter: currentStreak,
      highlight
    });
  }

  const totalMoves = onBeatCount + offBeatCount;
  const accuracyPct = totalMoves === 0 ? 0 : Math.round((onBeatCount / totalMoves) * 1000) / 10;

  return {
    mode,
    bpm,
    totalMoves,
    onBeatCount,
    offBeatCount,
    undoCount,
    finalStreak: currentStreak,
    maxStreak,
    accuracyPct,
    highlightCounts,
    log
  };
}

/**
 * Compares two streak reports strictly as (sessionA - sessionB).
 */
export function compareSessions(sessionA, sessionB) {
  if (!sessionA || !sessionB || typeof sessionA.maxStreak !== "number" || typeof sessionB.maxStreak !== "number") {
    throw new TypeError("Both sessionA and sessionB must be valid simulateStreak() reports.");
  }
  const maxStreakDiff = sessionA.maxStreak - sessionB.maxStreak;
  const accuracyPctDiff = Math.round((sessionA.accuracyPct - sessionB.accuracyPct) * 10) / 10;
  const onBeatDiff = sessionA.onBeatCount - sessionB.onBeatCount;

  let winner = "tie";
  if (maxStreakDiff > 0) winner = "A";
  else if (maxStreakDiff < 0) winner = "B";
  else if (accuracyPctDiff > 0) winner = "A";
  else if (accuracyPctDiff < 0) winner = "B";

  return {
    order: "A - B",
    maxStreakDiff,
    accuracyPctDiff,
    onBeatDiff,
    winner
  };
}

function isPathClear(from, to, blockedSet) {
  const df = Math.sign(to.file - from.file);
  const dr = Math.sign(to.rank - from.rank);
  let f = from.file + df;
  let r = from.rank + dr;
  while (f !== to.file || r !== to.rank) {
    if (blockedSet.has(formatSquare(f, r))) {
      return false;
    }
    f += df;
    r += dr;
  }
  return true;
}

export function canPieceAttack(piece, fromSquare, targetSquare, blockedSquares = []) {
  if (!VALID_PIECES.has(piece)) {
    throw new RangeError(`Invalid piece "${piece}". Expected one of N, B, R, Q, K, P (white pawn), p (black pawn).`);
  }
  const from = parseSquare(fromSquare);
  const to = parseSquare(targetSquare);
  if (from.square === to.square) return false;

  const blockedSet = new Set(blockedSquares.map((sq) => parseSquare(sq).square));
  const df = to.file - from.file;
  const dr = to.rank - from.rank;
  const adf = Math.abs(df);
  const adr = Math.abs(dr);

  switch (piece) {
    case "N":
      return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
    case "B":
      return adf === adr && isPathClear(from, to, blockedSet);
    case "R":
      return (adf === 0 || adr === 0) && isPathClear(from, to, blockedSet);
    case "Q":
      return (adf === adr || adf === 0 || adr === 0) && isPathClear(from, to, blockedSet);
    case "K":
      return adf <= 1 && adr <= 1;
    case "P": // White pawn attacks diagonally up (+1 rank)
      return adf === 1 && dr === 1;
    case "p": // Black pawn attacks diagonally down (-1 rank)
      return adf === 1 && dr === -1;
    default:
      return false;
  }
}

/**
 * Checks whether placing `piece` on `square` creates a chess fork against
 * two or more distinct target squares (accounting for blocking pieces on sliding rays).
 */
export function detectFork(piece, square, targets, blockedSquares = []) {
  if (!VALID_PIECES.has(piece)) {
    throw new RangeError(`Invalid piece "${piece}". Expected N, B, R, Q, K, P, or p.`);
  }
  const origin = parseSquare(square);
  if (!Array.isArray(targets) || targets.length === 0) {
    throw new RangeError("targets must be a non-empty array of algebraic squares.");
  }

  const uniqueTargets = [...new Set(targets.map((t) => parseSquare(t).square))];
  const attackedTargets = [];
  const missedTargets = [];

  for (const target of uniqueTargets) {
    if (canPieceAttack(piece, origin.square, target, blockedSquares)) {
      attackedTargets.push(target);
    } else {
      missedTargets.push(target);
    }
  }

  const isFork = attackedTargets.length >= 2;
  return {
    piece,
    square: origin.square,
    isFork,
    highlight: isFork ? "FORK" : "NONE",
    attackedTargets,
    missedTargets
  };
}

const OPENING_DRILLS = Object.freeze([
  {
    id: "knight-fork-preview",
    title: "Knight Fork Preview (3. Nxc7+)",
    highlight: "FORK",
    mode: "Two players or Normal bot",
    moves: ["1. Nc3 e5", "2. Nb5 Qh4", "3. Nxc7+"],
    forkPiece: "N",
    forkSquare: "c7",
    forkTargets: ["e8", "a8"],
    summary:
      "Matches the built-in 'Preview a highlight' demonstration on phonkchess.org: the knight lands on c7 to fork the Black king on e8 and rook on a8."
  },
  {
    id: "italian-game-fork",
    title: "Italian Game Beat Streak + Bishop Fork (4. Bxf7+)",
    highlight: "FORK",
    mode: "Two players",
    moves: ["1. e4 e5", "2. Nf3 Nc6", "3. Bc4 Bc5", "4. Bxf7+"],
    forkPiece: "B",
    forkSquare: "f7",
    forkTargets: ["e8", "g8"],
    summary:
      "Walkthrough line from phonkchess.org: land the first six moves on the 120 BPM pulse for a x6 streak, play 4. Bxf7+ to trigger a FORK highlight on e8 and g8, then press Undo to test kingside castling (O-O)."
  },
  {
    id: "fried-liver-setup",
    title: "Two Knights Attack Fork (6. Nxf7)",
    highlight: "FORK",
    mode: "Two players",
    moves: ["1. e4 e5", "2. Nf3 Nc6", "3. Bc4 Nf6", "4. Ng5 d5", "5. exd5 Nxd5", "6. Nxf7"],
    forkPiece: "N",
    forkSquare: "f7",
    forkTargets: ["d8", "h8"],
    summary:
      "Classic Fried Liver knight fork landing on f7 to threaten both the Black queen on d8 and rook on h8."
  },
  {
    id: "center-pawn-fork",
    title: "Center Pawn Fork Trick (7. d4)",
    highlight: "FORK",
    mode: "Two players",
    moves: ["1. e4 e5", "2. Nf3 Nc6", "3. Bc4 Bc5", "4. Nc3 Nf6", "5. O-O O-O", "6. Nxe5 Nxe5", "7. d4"],
    forkPiece: "P",
    forkSquare: "d4",
    forkTargets: ["c5", "e5"],
    summary:
      "Demonstrates a white pawn fork on d4 simultaneously attacking Black's bishop on c5 and knight on e5."
  },
  {
    id: "scholars-mate-impact",
    title: "Scholar's Mate Split-Screen Finish (4. Qxf7#)",
    highlight: "CHECKMATE",
    mode: "Two players",
    moves: ["1. e4 e5", "2. Qh5 Nc6", "3. Bc4 Nf6", "4. Qxf7#"],
    forkPiece: "Q",
    forkSquare: "f7",
    forkTargets: ["e8", "h5"],
    summary:
      "Fast four-move checkmate drill to test the Phonk Chess checkmate split-screen finish and the post-match 'Replay hit' control."
  }
]);

export function getOpeningDrills() {
  return OPENING_DRILLS.map((d) => ({ ...d, moves: [...d.moves], forkTargets: [...d.forkTargets] }));
}

export function getDrillById(id) {
  const found = OPENING_DRILLS.find((d) => d.id === id);
  if (!found) {
    throw new RangeError(`Unknown drill id "${id}". Available: ${OPENING_DRILLS.map((d) => d.id).join(", ")}`);
  }
  return { ...found, moves: [...found.moves], forkTargets: [...found.forkTargets] };
}

function csvEscape(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function sessionToCsv(report) {
  if (!report || !Array.isArray(report.log)) {
    throw new TypeError("report must be a valid simulateStreak() output.");
  }
  const header = ["step", "action", "san", "time_ms", "offset_ms", "on_beat", "streak_after", "highlight"];
  const rows = [header.join(",")];
  for (const row of report.log) {
    rows.push(
      [
        row.step,
        row.action,
        row.san,
        row.timeMs,
        row.offsetMs,
        row.onBeat,
        row.streakAfter,
        row.highlight
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  return `${rows.join("\n")}\n`;
}

export function drillToMarkdown(drill) {
  if (!drill || !drill.title || !Array.isArray(drill.moves)) {
    throw new TypeError("drill must be a valid drill object.");
  }
  return [
    `# ${drill.title}`,
    "",
    `- **Highlight Type:** ${drill.highlight}`,
    `- **Recommended Mode:** ${drill.mode}`,
    `- **Key Piece & Square:** ${drill.forkPiece} on \`${drill.forkSquare}\` attacking \`${drill.forkTargets.join(", ")}\``,
    "",
    "## Move Sequence",
    "",
    ...drill.moves.map((m) => `- ${m}`),
    "",
    "## Practice Notes",
    "",
    drill.summary,
    "",
    "Play live in your browser at [Phonk Chess](https://phonkchess.org/).",
    ""
  ].join("\n");
}
