---
name: writing-statements
description: The source of truth for writing the Hebrew statements that appear on Israelytics — the short standalone claims set in big type over colour bands. Use this whenever you are writing, editing, rewording, translating, adding, reordering or reviewing any statement, headline, band, caption or claim that appears on the site, and whenever someone asks for "another statement", "more lines", "make it sharper", "a political version", or hands you a list of statements to check. Also use it before writing any on-site text that quotes a number, because the grounding rules here decide which numbers may appear at all.
---

# Writing statements for Israelytics

## What a statement is

A **statement** is one complete claim, set large, that a reader takes in at a
glance and understands on its own. It is not a sentence in an essay. Nothing
comes before it and nothing comes after it — a reader may see it first, last,
alone on a phone screen, or in a screenshot with no page around it.

That framing drives everything below. Three things make a statement work:
it **fits**, it **stands alone**, and it is **true and traceable**.

## 1. It fits a phone

The bands are typeset at 32px on a 375px-wide screen. That gives roughly
25 Hebrew characters per line. Measured on the live page:

| Characters | Lines on a phone | Verdict |
|---|---|---|
| ≤ 25 | 1 | Good — rare and punchy |
| 26–45 | 2 | **The target.** Aim here. |
| 46–60 | 3 | Acceptable if the statement earns it |
| 60+ | 4 or more | Too long. Cut it or split it in two. |

Two lines is the sweet spot: enough room for a subject and a number, short
enough to read without scanning. One line is stronger when you can get it, but
don't mangle Hebrew to hit it.

Count characters including spaces and the final full stop. `scripts/check.mjs`
does this for a whole list at once — see [Checking your work](#checking-your-work).

If the type scale in the page changes, these numbers change with it. Re-measure
rather than trusting this table: load the page at 375px wide and check how many
lines a candidate actually occupies.

**Wrapping matters as much as length.** Hebrew wraps at spaces, so a 40-character
statement with one very long word can spill further than a 45-character one made
of short words. Read a long candidate on an actual narrow window before shipping.

## 2. It stands alone

Statements get shuffled, reordered, screenshotted and quoted individually. Any
statement that leans on its neighbours breaks the moment that happens.

Concretely, avoid:

- **Opening connectives** — `אבל`, `לעומת זאת`, `ולכן`, `וגם`, `בנוסף`. They
  promise a previous statement that may not be there.
- **Pronouns pointing outward** — `שם`, `הם`, `זה` when the referent lives in a
  different band.
- **Comparatives with a missing half** — `פי שניים` without saying than what.
- **Numbered or sequential framing** — `ראשית`, `שנית`, `המשך`.

The one exception worth knowing: a **pair** of statements can play off each
other (90% here / 5% there) as long as *each half is still a complete claim on
its own*. `בתל אביב־יפו הצביעו להן 5%` leans on its neighbour for the word
"them" — it works on the page but fails alone. Prefer `בתל אביב־יפו 5% הצביעו
למפלגות החרדיות` if the statement might travel.

## 3. It is true, and you can show where it came from

This is the rule that matters most, and the one that is easiest to break by
accident.

**Every number in a statement must be computed from the project's own data** —
`public/data/datasets/*.json`, built from the official Knesset results. Not
recalled, not estimated, not "roughly right". Israelytics is a provenance
project; a figure nobody can trace is the exact thing its whole structure exists
to prevent.

**Never invent a statistic about a real group.** Statements here name Haredim,
secular Israelis, Arab towns, settlements — real people who can be harmed by a
number that was made up to sound persuasive. An invented figure set in 32px type
on a public site is disinformation regardless of intent, and it discredits the
real figures sitting next to it. If a claim you want to make isn't in the data,
either find data that supports it or don't make the claim.

**If you didn't compute it, don't publish it.** External statistics (employment
rates, budget transfers, army service) may well be true, but they aren't in this
repo and you can't verify them from here. Either bring the source into
`pipeline/` properly, with a `SOURCE.md`, or leave the claim out.

**Show the derivation on the page.** Any page carrying these statements needs a
visible note saying which election the figures come from and how each measure is
defined — haredi share = (Shas + UTJ) / valid votes; margin = (R−L)/(R+L). A
reader who wants to check you should be able to.

### Computing a figure

Read the value through the cell helpers, since a cell is either a bare number or
`{v, parts}`:

```bash
node -e "
const d=require('./public/data/datasets/haredi-vote.json');
const geo=require('./public/data/geo.json');
const val=c=>c==null?null:(typeof c==='object'?c.v:c);
const last=d.timesteps[d.timesteps.length-1].id;
for(const [code,cell] of Object.entries(d.cities)){
  const v=val(cell[last]); if(v==null) continue;
  const g=geo.cities[code]; if(!g||(g.weight||0)<100000) continue;
  console.log(g.nameHe, (v*100).toFixed(1)+'%');
}"
```

Round the way a reader would: `90%`, not `89.97%`. Rounding is fine; changing
the direction of a number is not. If a figure is 42.1%, `42%` is honest and
`כמעט חצי` is not.

## Voice

The force comes from **specificity and juxtaposition**, not from adjectives.
A number placed next to another number argues on its own; a number wrapped in
`שערורייתי` argues less, because the reader now has to trust you instead of the
figure.

Statements may be political — this is a site about Israeli politics and pretending
otherwise would be its own distortion. Being political means choosing *which* true
things to place next to each other. It does not mean bending them.

Prefer plain present-tense Hebrew. Prefer digits to spelled-out numbers (`97%`
reads faster than `תשעים ושבעה אחוזים` and eats far fewer of your 45 characters).
Use the Hebrew maqaf `־` in ranges and hyphenated names.

## Examples

**Good:**

| Statement | Chars | Why |
|---|---|---|
| `בבני ברק 90% הצביעו למפלגות החרדיות.` | 36 | Two lines, complete alone, straight from the data |
| `במודיעין עילית: 97 אחוז.` | 24 | One line. The colon does the work of a clause |
| `תשע כנסות עברו. המספר לא זז.` | 28 | An argument, and the series really is flat |

**Not good:**

| Statement | Problem |
|---|---|
| `החרדים לוקחים בממוצע 10 אלף שקל בחודש מהחילונים.` | Invented figure about a real group. Nothing in the data supports it |
| `ולעומת זאת, שם המספר נמוך בהרבה.` | Opens with a connective and points at a band that may not be adjacent |
| `בבני ברק תשעה מכל עשרה מצביעים בחרו במפלגות החרדיות בבחירות האחרונות.` | 69 chars → four lines on a phone. Same claim as the first good example, three times the length |
| `בירושלים יש הצבעה חרדית מדאיגה מאוד.` | Adjective doing the work a number should do; not checkable |

## Checking your work

Run the checker over a list of candidate statements — it reports character
count, predicted line count on a phone, and flags the independence problems
that are mechanically detectable:

```bash
node .claude/skills/writing-statements/scripts/check.mjs "statement one" "statement two"
```

It can't tell you whether a number is real. That part is on you: for every
figure in a statement, be able to point at the dataset and the timestep it came
from.

Before shipping a set of statements, confirm each one:

- [ ] 45 characters or fewer (60 absolute maximum)
- [ ] Reads as a complete claim with nothing else on screen
- [ ] Every number computed from `public/data/`, and you know which timestep
- [ ] Nothing asserted about a group that the data doesn't show
- [ ] The page carries a visible source note
