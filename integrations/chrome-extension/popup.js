const FILES = "abcdefgh";
const parseSq = (sq) => {
  if (!/^[a-h][1-8]$/.test(sq)) throw new Error(`Invalid square: ${sq}`);
  return { f: FILES.indexOf(sq[0]), r: Number(sq[1]) - 1 };
};
const canAttack = (p, aSq, bSq) => {
  if (aSq === bSq) return false;
  const a = parseSq(aSq), b = parseSq(bSq);
  const df = b.f - a.f, dr = b.r - a.r, adf = Math.abs(df), adr = Math.abs(dr);
  if (p === "N") return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
  if (p === "B") return adf === adr;
  if (p === "R") return adf === 0 || adr === 0;
  if (p === "Q") return adf === adr || adf === 0 || adr === 0;
  if (p === "P") return adf === 1 && dr === 1;
  if (p === "p") return adf === 1 && dr === -1;
  throw new Error(`Unsupported piece: ${p}`);
};

document.getElementById("checkBeatBtn").addEventListener("click", () => {
  const ms = Number(document.getElementById("msInput").value);
  const out = document.getElementById("beatOut");
  if (!Number.isFinite(ms) || ms < 0) {
    out.textContent = "Error: Enter a non-negative number in ms.";
    return;
  }
  const b = ms / 500;
  const diff = b - Math.round(b);
  const ok = Math.abs(diff) <= 0.22 + 1e-9;
  out.textContent = `${ok ? "On beat!" : "Off beat"} (${Math.round(diff * 500)} ms from beat #${Math.round(b)})`;
});

document.getElementById("checkForkBtn").addEventListener("click", () => {
  const out = document.getElementById("forkOut");
  try {
    const [piece, sq, targetsRaw] = document.getElementById("forkInput").value.trim().split(/\s+/);
    const targets = (targetsRaw || "").split(",").filter(Boolean);
    const hits = targets.filter((t) => canAttack(piece, sq, t));
    out.textContent = hits.length >= 2 ? `FORK! Hits: ${hits.join(", ")}` : `No fork (hits: ${hits.join(", ") || "none"})`;
  } catch (err) {
    out.textContent = `Error: ${err.message}`;
  }
});
