import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  BPM,
  BEAT_MS,
  ON_BEAT_TOLERANCE_MS,
  compareSessions,
  detectFork,
  drillToMarkdown,
  evaluateBeatTiming,
  getDrillById,
  getOpeningDrills,
  sessionToCsv,
  simulateStreak
} from "../index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI = join(__dirname, "..", "bin", "phonkchess-kit.js");

test("120 BPM beat timing window exact boundaries (±110 ms)", () => {
  assert.equal(BPM, 120);
  assert.equal(BEAT_MS, 500);
  assert.equal(ON_BEAT_TOLERANCE_MS, 110);

  assert.equal(evaluateBeatTiming(500).onBeat, true);
  assert.equal(evaluateBeatTiming(610).onBeat, true); // +110 ms exact boundary
  assert.equal(evaluateBeatTiming(390).onBeat, true); // -110 ms exact boundary
  assert.equal(evaluateBeatTiming(611).onBeat, false); // +111 ms off beat
  assert.equal(evaluateBeatTiming(389).onBeat, false); // -111 ms off beat
  assert.equal(evaluateBeatTiming(750).label, "Off beat");

  assert.throws(() => evaluateBeatTiming(-1), RangeError);
  assert.throws(() => evaluateBeatTiming(Number.NaN), RangeError);
  assert.throws(() => evaluateBeatTiming(500, 0), RangeError);
});

test("streak simulation, off-beat reset, Undo restoration, and A - B comparison", () => {
  const reportA = simulateStreak(
    [
      { timeMs: 500, san: "1. e4" },
      { timeMs: 1000, san: "1...e5" },
      { timeMs: 1750, san: "2. Nf3" }, // off beat -> resets to 0
      { undo: true },                  // restores streak to 2
      { timeMs: 2000, san: "2. Nf3" }, // streak -> 3
      { timeMs: 2500, san: "2...Nc6", highlight: "FORK" } // streak -> 4
    ],
    { mode: "two-players" }
  );

  assert.equal(reportA.finalStreak, 4);
  assert.equal(reportA.maxStreak, 4);
  assert.equal(reportA.onBeatCount, 4);
  assert.equal(reportA.offBeatCount, 1);
  assert.equal(reportA.undoCount, 1);
  assert.equal(reportA.highlightCounts.FORK, 1);

  const reportB = simulateStreak([
    { timeMs: 500, san: "1. e4" },
    { timeMs: 1000, san: "1...e5" }
  ]);
  const diffAB = compareSessions(reportA, reportB);
  assert.equal(diffAB.order, "A - B");
  assert.equal(diffAB.maxStreakDiff, 2);
  assert.equal(diffAB.winner, "A");

  const diffBA = compareSessions(reportB, reportA);
  assert.equal(diffBA.maxStreakDiff, -2);
  assert.equal(diffBA.winner, "B");

  const tie = compareSessions(reportB, reportB);
  assert.equal(tie.maxStreakDiff, 0);
  assert.equal(tie.winner, "tie");

  assert.throws(() => simulateStreak([{ timeMs: 500, highlight: "BLUNDER" }]), RangeError);
  assert.throws(() => simulateStreak([], { mode: "blitz" }), RangeError);
});

test("chess fork geometry including knight, bishop, pawn, and blocked sliding rays", () => {
  // Knight fork preview from phonkchess.org: 3. Nxc7+ attacks e8 and a8
  const knightFork = detectFork("N", "c7", ["e8", "a8"]);
  assert.equal(knightFork.isFork, true);
  assert.equal(knightFork.highlight, "FORK");
  assert.deepEqual(knightFork.attackedTargets, ["e8", "a8"]);

  // Italian Game 4. Bxf7+ attacks e8 and g8
  const bishopFork = detectFork("B", "f7", ["e8", "g8"]);
  assert.equal(bishopFork.isFork, true);
  assert.deepEqual(bishopFork.attackedTargets, ["e8", "g8"]);

  // Sliding rook blocked by piece on e4 cannot fork e8
  const blockedRook = detectFork("R", "e2", ["e8", "a2"], ["e4"]);
  assert.equal(blockedRook.isFork, false);
  assert.deepEqual(blockedRook.attackedTargets, ["a2"]);
  assert.deepEqual(blockedRook.missedTargets, ["e8"]);

  // White pawn fork on d4 attacks c5 and e5
  const pawnFork = detectFork("P", "d4", ["c5", "e5"]);
  assert.equal(pawnFork.isFork, true);

  assert.throws(() => detectFork("Z", "e4", ["d5", "f5"]), RangeError);
  assert.throws(() => detectFork("N", "z9", ["e8", "a8"]), RangeError);
});

test("drills, CSV export, and markdown rendering", () => {
  const drills = getOpeningDrills();
  assert.ok(drills.length >= 5);
  const italian = getDrillById("italian-game-fork");
  const md = drillToMarkdown(italian);
  assert.match(md, /https:\/\/phonkchess\.org\//);
  assert.match(md, /4\. Bxf7\+/);

  const report = simulateStreak([{ timeMs: 500, san: "1. e4" }]);
  const csv = sessionToCsv(report);
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 2);
  assert.equal(lines[0], "step,action,san,time_ms,offset_ms,on_beat,streak_after,highlight");
  assert.match(lines[1], /^1,move,1\. e4,500,0,true,1,$/);

  assert.throws(() => getDrillById("nonexistent"), RangeError);
});

test("CLI valid commands and non-zero exit codes on invalid inputs", () => {
  const beatOut = JSON.parse(execFileSync("node", [CLI, "beat", "610"], { encoding: "utf8" }));
  assert.equal(beatOut.onBeat, true);

  const forkOut = JSON.parse(execFileSync("node", [CLI, "fork", "N", "c7", "e8,a8"], { encoding: "utf8" }));
  assert.equal(forkOut.isFork, true);

  const csvOut = execFileSync(
    "node",
    [CLI, "streak", join(__dirname, "..", "examples", "italian-streak-session.json"), "--csv"],
    { encoding: "utf8" }
  );
  assert.match(csvOut, /4\. Bxf7\+/);

  assert.throws(() => execFileSync("node", [CLI, "beat", "-5"], { stdio: "pipe" }));
  assert.throws(() => execFileSync("node", [CLI, "unknown-cmd"], { stdio: "pipe" }));
});
