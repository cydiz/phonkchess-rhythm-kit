export const BPM: number;
export const BEAT_MS: number;
export const ON_BEAT_TOLERANCE_BEATS: number;
export const ON_BEAT_TOLERANCE_MS: number;
export const BEAT_BARS: number;

export type ChessPiece = "N" | "B" | "R" | "Q" | "K" | "P" | "p";
export type HighlightType = "FORK" | "CHECK" | "CHECKMATE";
export type GameMode = "bot" | "two-players";

export interface SquareCoord {
  file: number;
  rank: number;
  square: string;
}

export interface BeatTimingResult {
  timestampMs: number;
  bpm: number;
  beatMs: number;
  beatPosition: number;
  nearestBeat: number;
  offsetMs: number;
  absBeatError: number;
  toleranceMs: number;
  barIndex: number;
  onBeat: boolean;
  label: "On beat!" | "Off beat";
}

export interface MoveEvent {
  timeMs?: number;
  san?: string;
  undo?: boolean;
  highlight?: HighlightType | null;
}

export interface StreakLogEntry {
  step: number;
  action: "move" | "undo";
  san: string | null;
  timeMs: number | null;
  offsetMs: number | null;
  onBeat: boolean | null;
  streakAfter: number;
  highlight: HighlightType | null;
}

export interface StreakReport {
  mode: GameMode;
  bpm: number;
  totalMoves: number;
  onBeatCount: number;
  offBeatCount: number;
  undoCount: number;
  finalStreak: number;
  maxStreak: number;
  accuracyPct: number;
  highlightCounts: Record<HighlightType, number>;
  log: StreakLogEntry[];
}

export interface SessionComparison {
  order: "A - B";
  maxStreakDiff: number;
  accuracyPctDiff: number;
  onBeatDiff: number;
  winner: "A" | "B" | "tie";
}

export interface ForkResult {
  piece: ChessPiece;
  square: string;
  isFork: boolean;
  highlight: "FORK" | "NONE";
  attackedTargets: string[];
  missedTargets: string[];
}

export interface OpeningDrill {
  id: string;
  title: string;
  highlight: HighlightType;
  mode: string;
  moves: string[];
  forkPiece: ChessPiece;
  forkSquare: string;
  forkTargets: string[];
  summary: string;
}

export function parseSquare(square: string): SquareCoord;
export function formatSquare(file: number, rank: number): string;
export function evaluateBeatTiming(timestampMs: number, bpm?: number): BeatTimingResult;
export function simulateStreak(
  events: MoveEvent[],
  options?: { mode?: GameMode; bpm?: number }
): StreakReport;
export function compareSessions(sessionA: StreakReport, sessionB: StreakReport): SessionComparison;
export function canPieceAttack(
  piece: ChessPiece,
  fromSquare: string,
  targetSquare: string,
  blockedSquares?: string[]
): boolean;
export function detectFork(
  piece: ChessPiece,
  square: string,
  targets: string[],
  blockedSquares?: string[]
): ForkResult;
export function getOpeningDrills(): OpeningDrill[];
export function getDrillById(id: string): OpeningDrill;
export function sessionToCsv(report: StreakReport): string;
export function drillToMarkdown(drill: OpeningDrill): string;
