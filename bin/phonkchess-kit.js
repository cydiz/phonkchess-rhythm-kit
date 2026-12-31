#!/usr/bin/env node
import { readFileSync } from "node:fs";
import {
  BPM,
  compareSessions,
  detectFork,
  drillToMarkdown,
  evaluateBeatTiming,
  getDrillById,
  getOpeningDrills,
  sessionToCsv,
  simulateStreak
} from "../index.js";

const VERSION = "1.0.0";

function printHelp() {
  console.log(`phonkchess-kit v${VERSION} — Offline 120 BPM Rhythm & Fork Companion for Phonk Chess (https://phonkchess.org/)

Usage:
  phonkchess-kit beat <ms> [--bpm 120]
  phonkchess-kit fork <piece> <square> <sq1,sq2,...> [--block sqA,sqB]
  phonkchess-kit streak <session.json> [--mode bot|two-players] [--csv]
  phonkchess-kit compare <sessionA.json> <sessionB.json>
  phonkchess-kit drills [id] [--markdown]
  phonkchess-kit --version | --help

Pieces: N (Knight), B (Bishop), R (Rook), Q (Queen), K (King), P (White Pawn), p (Black Pawn)`);
}

function getFlagValue(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1) return null;
  if (idx + 1 >= args.length) {
    throw new Error(`Missing value after ${flag}`);
  }
  return args[idx + 1];
}

function loadJson(filePath) {
  const raw = readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    printHelp();
    process.exit(0);
  }
  if (args.includes("--version") || args.includes("-v")) {
    console.log(VERSION);
    process.exit(0);
  }

  const [cmd, ...rest] = args;
  try {
    if (cmd === "beat") {
      if (rest.length === 0) throw new Error("Missing timestamp in milliseconds.");
      const ms = Number(rest[0]);
      const bpmRaw = getFlagValue(rest, "--bpm");
      const bpm = bpmRaw === null ? BPM : Number(bpmRaw);
      console.log(JSON.stringify(evaluateBeatTiming(ms, bpm), null, 2));
      return;
    }

    if (cmd === "fork") {
      if (rest.length < 3) {
        throw new Error("Usage: phonkchess-kit fork <piece> <square> <sq1,sq2,...> [--block sqA,sqB]");
      }
      const [piece, square, targetsRaw] = rest;
      const targets = targetsRaw.split(",").map((s) => s.trim()).filter(Boolean);
      const blockRaw = getFlagValue(rest, "--block");
      const blocked = blockRaw ? blockRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
      console.log(JSON.stringify(detectFork(piece, square, targets, blocked), null, 2));
      return;
    }

    if (cmd === "streak") {
      if (rest.length === 0) throw new Error("Usage: phonkchess-kit streak <session.json> [--mode bot|two-players] [--csv]");
      const data = loadJson(rest[0]);
      const events = Array.isArray(data) ? data : data.events;
      const mode = getFlagValue(rest, "--mode") ?? data.mode ?? "bot";
      const report = simulateStreak(events, { mode });
      if (rest.includes("--csv")) {
        process.stdout.write(sessionToCsv(report));
      } else {
        console.log(JSON.stringify(report, null, 2));
      }
      return;
    }

    if (cmd === "compare") {
      if (rest.length < 2) throw new Error("Usage: phonkchess-kit compare <sessionA.json> <sessionB.json>");
      const dataA = loadJson(rest[0]);
      const dataB = loadJson(rest[1]);
      const repA = simulateStreak(Array.isArray(dataA) ? dataA : dataA.events, { mode: dataA.mode ?? "bot" });
      const repB = simulateStreak(Array.isArray(dataB) ? dataB : dataB.events, { mode: dataB.mode ?? "bot" });
      console.log(JSON.stringify({ sessionA: repA, sessionB: repB, diff: compareSessions(repA, repB) }, null, 2));
      return;
    }

    if (cmd === "drills") {
      const positional = rest.filter((a) => !a.startsWith("--"));
      if (positional.length === 0) {
        console.log(JSON.stringify(getOpeningDrills(), null, 2));
        return;
      }
      const drill = getDrillById(positional[0]);
      if (rest.includes("--markdown")) {
        process.stdout.write(drillToMarkdown(drill));
      } else {
        console.log(JSON.stringify(drill, null, 2));
      }
      return;
    }

    throw new Error(`Unknown command "${cmd}". Run "phonkchess-kit --help" for usage.`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
