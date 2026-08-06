#!/usr/bin/env node
// Checks candidate Israelytics statements against the mobile-fit and
// independence rules in ../SKILL.md.
//
//   node check.mjs "בבני ברק 90% הצביעו למפלגות החרדיות." "..."
//   cat statements.txt | node check.mjs
//
// Line counts are estimated from the measured ~25 Hebrew characters per line at
// 32px on a 375px screen. Wrapping depends on where the spaces fall, so a
// borderline statement is worth eyeballing on a real narrow window too — the
// estimate is a filter, not a verdict.

// Calibrated against the live page: 24 reproduces the browser's line count for
// every statement measured at 32px on a 375px screen.
const CHARS_PER_LINE = 24;

// Words that promise a neighbouring statement the reader may never see. The
// leading vav is stripped before matching, so "ולעומת" catches on "לעומת".
const OPENERS = [
  "אבל", "אך", "לכן", "גם", "בנוסף", "לעומת", "כלומר",
  "אילו", "אולם", "מנגד", "ראשית", "שנית", "שלישית", "לסיכום", "כך", "אז"
];

function estimateLines(text) {
  // Greedy wrap on spaces, the way the browser does it.
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const need = used === 0 ? word.length : used + 1 + word.length;
    if (need > CHARS_PER_LINE && used > 0) {
      lines++;
      used = word.length;
    } else {
      used = need;
    }
  }
  return lines;
}

function check(text) {
  const chars = text.length;
  const lines = estimateLines(text);
  const problems = [];
  const notes = [];

  if (chars > 60) problems.push(`${chars} chars — over the 60 hard cap, cut or split it`);
  else if (chars > 45) problems.push(`${chars} chars — over the 45 target, three lines on a phone`);

  if (lines > 3) problems.push(`wraps to ~${lines} lines on a phone`);

  const first = text.trim().replace(/^[^\p{L}\p{N}]+/u, "").split(/\s+/)[0]?.replace(/[,.]$/, "");
  const stem = first?.startsWith("ו") ? first.slice(1) : first;
  if (OPENERS.includes(first) || OPENERS.includes(stem)) {
    problems.push(`opens with "${first}" — leans on a statement that may not be there`);
  }

  // A note, not a failure: a closing line legitimately carries no figure. It is
  // only a problem when the statement asserts something a number should carry,
  // and no script can tell those apart.
  if (!/\d/.test(text)) {
    notes.push("no number — fine for a closing line, otherwise check it isn't an unbacked assertion");
  }

  return { text, chars, lines, problems, notes };
}

const args = process.argv.slice(2);
const input = args.length
  ? args
  : require("node:fs").readFileSync(0, "utf8").split("\n").map((l) => l.trim()).filter(Boolean);

if (!input.length) {
  console.error('usage: node check.mjs "statement" ["statement" ...]');
  process.exit(1);
}

let failed = 0;
for (const statement of input) {
  const r = check(statement);
  const ok = r.problems.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FLAG"}  ${String(r.chars).padStart(3)} chars  ~${r.lines} line(s)  ${r.text}`);
  for (const p of r.problems) console.log(`        - ${p}`);
  for (const n of r.notes) console.log(`        ? ${n}`);
}

console.log(`\n${input.length - failed}/${input.length} clean.`);
console.log("Character fit is all this checks. Whether each number is real is on you —");
console.log("point at the dataset and timestep for every figure before shipping.");
