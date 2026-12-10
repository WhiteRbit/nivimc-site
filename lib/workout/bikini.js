// The 6-year Bikini Pro plan (Nov 2026 to Oct 2032): phases, the weekly split for each
// stage, sets and reps by month, deload weeks, macros and yearly checkpoints.
// Exercises point at library ids; `note` adds the plan's own cue (e.g. "pause reps").

import { fromKey } from "./program";

export const PLAN_START = "2026-11-04";
const DAY_MS = 864e5;

const daysSince = (dateKey) => Math.round((fromKey(dateKey) - fromKey(PLAN_START)) / DAY_MS);
export const monthsIn = (dateKey) => Math.max(0, Math.floor(daysSince(dateKey) / 30.4375));
export const yearOf = (dateKey) => Math.min(6, Math.floor(monthsIn(dateKey) / 12) + 1);
export const weekOf = (dateKey) => Math.max(0, Math.floor(daysSince(dateKey) / 7)) + 1;

export const PHASES = [
  {
    id: 1,
    name: "Foundation",
    when: "Year 1 · Nov 2026 to Oct 2027",
    years: [1],
    goal: "Build base strength, learn every lift, lose some body fat.",
    notes: [
      "Months 1 to 6: 3 sets of 10 to 12, form first. Move up a weight step when all sets hit 12. Log machine settings.",
      "Months 7 to 12: 3 to 4 sets of 8 to 12 on main lifts, 12 to 15 on isolation moves.",
      "Cardio: 7,000 to 10,000 steps a day.",
    ],
  },
  {
    id: 2,
    name: "Build",
    when: "Year 2 · Nov 2027 to Oct 2028",
    years: [2],
    goal: "Shape the bikini look: round glutes, capped shoulders, wide upper back, small waist.",
    notes: [
      "Glutes 3 days, shoulders 2 days.",
      "Heavy compound lifts 6 to 10 reps; isolation 12 to 20 reps.",
      "Keep core work light: control and stomach vacuums, no heavy oblique work.",
      "Start posing practice halfway through the year, 10 to 15 min, 3 times a week.",
      "By month 18: hire a bikini coach and watch a local CPA show.",
    ],
  },
  {
    id: 3,
    name: "First show",
    when: "Year 3 · Nov 2028 to Oct 2029",
    years: [3],
    goal: "First competition, likely a local CPA show, in your Masters age class and Open bikini.",
    notes: [
      "Months 1 to 4: last off-season push on your weakest area.",
      "Months 5 to 10: contest prep, losing about 0.5% body weight a week. Training stays heavy. Posing daily in the last 8 weeks.",
      "Show week: follow your coach's peak week plan exactly.",
      "Months 11 to 12: reverse diet over 8 to 12 weeks.",
    ],
  },
  {
    id: 4,
    name: "Refine and compete",
    when: "Years 4 to 5 · Nov 2029 to Oct 2031",
    years: [4, 5],
    goal: "Alternate improvement seasons with one show season a year.",
    notes: [
      "Improvement season (7 to 9 months): small surplus, heaviest training of the cycle.",
      "Show season (4 to 6 months): prep, then 1 to 2 shows close together.",
      "Year 4 target: top 3 at provincials, qualify for CPA Nationals.",
      "Year 5 target: Nationals or another pro qualifier, top 5.",
      "After each show: ask judges for feedback and adjust.",
    ],
  },
  {
    id: 5,
    name: "Pro card push",
    when: "Year 6 · Nov 2031 to Oct 2032",
    years: [6],
    goal: "Peak for one or two pro qualifiers.",
    notes: [
      "Pick the target show early, such as the CPA Canadian National Pro Qualifier.",
      "Enter Masters and Open.",
      "Keep a backup qualifier 2 to 6 weeks after the first.",
      "No card yet? Another improvement season, then try again.",
    ],
  },
];

export const phaseOf = (dateKey) => PHASES.find((p) => p.years.includes(yearOf(dateKey)));

export const PLAN_RULES = [
  "Exercise order: assisted machines first, then free weights, then cables, then machines.",
  "Add one rep or a little weight on main lifts each week, and log everything.",
  "End most sets with 1 to 3 reps left in the tank.",
  "Deload every 7th week: half the sets, same weights.",
  "Sleep 7+ hours.",
  "Yearly bloodwork and a doctor check-in, plus one before each contest prep.",
];

// kind: "main" (compound), "iso" (isolation), "assist" (assisted machine), "core" (fixed reps)
const x = (exId, kind = "main", extra = {}) => ({ exId, kind, ...extra });

// The rotation: sessions follow each other in this order whatever the weekday. A skipped
// day leaves the next session waiting, and a switched day continues from what was done.
const CORE_MAT = [
  x("dead-bug", "core", { reps: "8 / side" }),
  x("bird-dog", "core", { reps: "8 / side" }),
  x("side-plank", "core", { reps: "20 s / side", note: "From the knees" }),
  x("heel-taps", "core", { reps: "10 / side" }),
  x("plank", "core", { reps: "20 s", note: "Forearms, from the knees" }),
];
const CURLS = [
  x("hammer-curls", "iso", { note: "Neutral grip · brachialis" }),
  x("concentration-curls", "iso", { note: "Arm in front · short head" }),
];

const ROT_FOUNDATION = [
  {
    id: "quads",
    type: "lower",
    title: "Legs: quads + glutes",
    lower: true,
    ex: [x("goblet-squats"), x("bulgarian-split-squats"), x("step-ups"), x("hip-thrusts"), x("one-leg-toe-raises", "iso")],
  },
  {
    id: "pull",
    type: "upper",
    title: "Pull + shoulders",
    ex: [
      x("assisted-pull-ups", "assist"),
      x("lat-pulldowns"),
      x("one-arm-dumbbell-rows"),
      x("arnold-press"),
      x("lateral-raises", "iso"),
      x("face-pulls", "iso"),
    ],
  },
  { id: "rest", type: "rest", title: "Rest day", rest: true },
  {
    id: "hams",
    type: "lower",
    title: "Legs: hamstrings + glutes",
    lower: true,
    ex: [
      x("hip-thrusts"),
      x("dumbbell-romanian-deadlifts"),
      x("cable-pull-throughs"),
      x("seated-leg-curls", "iso"),
      x("cable-hip-abductions", "iso"),
    ],
  },
  {
    id: "push",
    type: "upper",
    title: "Push + triceps",
    ex: [
      x("assisted-dips", "assist"),
      x("dumbbell-bench-press"),
      x("incline-dumbbell-press"),
      x("pushdowns", "iso"),
      x("cable-overhead-triceps-extensions", "iso"),
    ],
  },
  { id: "core", type: "core", title: "Core + biceps (dumbbells and mat)", core: true, ex: [...CURLS, ...CORE_MAT] },
];

const ROT_BUILD = [
  {
    id: "quads",
    type: "lower",
    title: "Legs: quads + glutes",
    lower: true,
    ex: [
      x("squats", "main", { note: "Glute stance" }),
      x("bulgarian-split-squats"),
      x("step-ups"),
      x("leg-extensions", "iso"),
      x("cable-hip-abductions", "iso"),
    ],
  },
  {
    id: "pull",
    type: "upper",
    title: "Pull + shoulders",
    ex: [
      x("assisted-pull-ups", "assist"),
      x("chest-supported-rows"),
      x("lat-pulldowns"),
      x("dumbbell-press", "main", { note: "Standing" }),
      x("lateral-raises", "iso"),
      x("cable-rear-delt-flys", "iso"),
    ],
  },
  { id: "rest", type: "rest", title: "Rest day", rest: true },
  {
    id: "hams",
    type: "lower",
    title: "Legs: hamstrings + glutes",
    lower: true,
    ex: [
      x("hip-thrusts", "main", { note: "Pause reps" }),
      x("romanian-deadlifts"),
      x("cable-pull-throughs"),
      x("lying-leg-curls", "iso"),
      x("cable-back-kicks", "iso"),
    ],
  },
  {
    id: "push",
    type: "upper",
    title: "Push + triceps",
    ex: [
      x("assisted-dips", "assist"),
      x("incline-dumbbell-press"),
      x("dumbbell-bench-press"),
      x("low-pulley-lateral-raises", "iso"),
      x("cable-overhead-triceps-extensions", "iso"),
      x("pushdowns", "iso"),
    ],
  },
  {
    id: "core",
    type: "core",
    title: "Core + biceps + posing",
    core: true,
    ex: [
      ...CURLS,
      x("stomach-vacuum", "core", { reps: "20 s", sets: 5 }),
      x("dead-bug", "core", { reps: "8 / side" }),
      x("side-plank", "core", { reps: "20-30 s / side" }),
      x("posing-practice", "core", { reps: "15 min", sets: 1 }),
    ],
  },
];

export const rotationFor = (dateKey) => (yearOf(dateKey) === 1 ? ROT_FOUNDATION : ROT_BUILD);

// Which rotation session a logged day was. Days logged before the rotation are matched
// by their title, or by the weekday session they were switched to.
const TITLE_IDS = {
  "Legs: quads + glutes": "quads",
  "Lower: quads": "quads",
  "Lower: full leg + glutes": "quads",
  "Quads + glutes": "quads",
  "Pull + shoulders": "pull",
  "Upper: pull": "pull",
  "Shoulders + back": "pull",
  "Legs: hamstrings + glutes": "hams",
  "Lower: glutes + hamstrings": "hams",
  "Glutes + hamstrings": "hams",
  "Glute focus": "hams",
  "Push + triceps": "push",
  "Upper: push": "push",
  "Shoulders + arms + chest": "push",
  "Core + biceps (dumbbells and mat)": "core",
  "Core + biceps + posing": "core",
  "Core (mat, no machines)": "core",
  "Core + posing": "core",
  "Rest day": "rest",
};
const LEGACY_WEEKDAY = { 0: "rest", 1: "quads", 2: "push", 3: "hams", 4: "pull", 5: "quads", 6: "core" };
export const sessionIdOf = (log) =>
  log?.session ?? TITLE_IDS[log?.title] ?? (log?.planDay != null ? LEGACY_WEEKDAY[log.planDay] : null) ?? null;

// One rotation session with sets and reps for the date's month (halved in a deload week).
export function sessionFor(dateKey, id) {
  const rot = rotationFor(dateKey);
  const s = rot.find((r) => r.id === id) ?? rot[0];
  const deload = isDeload(dateKey);
  const ex = (s.ex ?? []).map((e) => withSets(e, dateKey, deload));
  return { ...s, ex, deload };
}

// The weekday plan the old Bikini Pro app used for a date (for converting its log).
export const legacySessionFor = (dateKey) => sessionFor(dateKey, LEGACY_WEEKDAY[fromKey(dateKey).getDay()]);

// Lower, upper or core: the type of the session trained on a day, if any.
export const typeOf = (log, dateKey) =>
  (log?.exercises ?? []).some((e) => e.sets?.some((x) => x.done))
    ? (rotationFor(dateKey).find((r) => r.id === sessionIdOf(log))?.type ?? null)
    : null;

export const rotationSessions = (dateKey) => rotationFor(dateKey).map((s) => sessionFor(dateKey, s.id));

const withSets = (e, dateKey, deload) => {
  const p = prescribe(e, dateKey);
  return { ...e, ...p, sets: deload ? Math.max(1, Math.ceil(p.sets / 2)) : p.sets };
};

const shiftKey = (dateKey, days) => {
  const d = fromKey(dateKey);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const trained = (log) => (log?.exercises ?? []).some((e) => e.sets?.some((s) => s.done));

/**
 * The session due on `dateKey`, from what was actually trained before it:
 * - the one after the last trained session, skipping any trained in the last few
 *   sessions (so a switched or repeated day doesn't drop or repeat one);
 * - the rest day when the session before it was trained yesterday (`skipRest` skips it);
 * - nothing trained yet: the first session.
 * Returns { id, after: { key, id } | null, rest }.
 */
export function nextSession(logs, dateKey, { skipRest = false } = {}) {
  const rot = rotationFor(dateKey);
  const n = rot.length;
  const hist = Object.keys(logs)
    .filter((k) => k < dateKey && trained(logs[k]) && sessionIdOf(logs[k]))
    .sort()
    .reverse()
    .map((k) => ({ key: k, id: sessionIdOf(logs[k]) }));
  const first = rot.find((r) => !r.rest);
  if (!hist.length) return { id: first.id, after: null, rest: false };
  const last = hist[0];
  const i = rot.findIndex((r) => r.id === last.id);
  if (i < 0) return { id: first.id, after: last, rest: false };
  const restNext = rot[(i + 1) % n];
  if (!skipRest && restNext.rest && last.key === shiftKey(dateKey, -1)) return { id: restNext.id, after: last, rest: true };
  // Never the same type as the last session (no upper after upper), and prefer one that
  // wasn't trained in the last few sessions so a switched day's session is still owed.
  const recent = new Set(hist.slice(0, rot.filter((r) => !r.rest).length - 1).map((h) => h.id));
  for (const strict of [true, false]) {
    for (let s = 1; s <= n; s++) {
      const c = rot[(i + s) % n];
      if (c.rest || c.type === rot[i].type) continue;
      if (!strict || !recent.has(c.id)) return { id: c.id, after: last, rest: false };
    }
  }
  return { id: first.id, after: last, rest: false };
}

/**
 * The coming days if each one is trained as planned: [{ key, id, title, rest }].
 * The first day uses what's already chosen or logged for it.
 */
export function upcoming(logs, fromDate, days = 7) {
  const fake = { ...logs };
  const out = [];
  for (let d = 0; d < days; d++) {
    const key = shiftKey(fromDate, d);
    const own = d === 0 ? sessionIdOf(logs[key]) : null;
    const id = own ?? nextSession(fake, key).id;
    const s = rotationFor(key).find((r) => r.id === id);
    out.push({ key, id, title: s?.title ?? "", rest: Boolean(s?.rest) });
    fake[key] = s?.rest ? {} : { session: id, exercises: [{ sets: [{ done: true }] }] };
  }
  return out;
}

/**
 * Your usual version of a session: the exercises you actually did (with ticked sets)
 * the last time you trained it, in the order you did them. Sets and reps still follow
 * the plan for this month. Null until you've logged it once.
 */
export function learnedSession(session, logs, dateKey, isCore = () => false) {
  if (session.rest) return null;
  const keys = Object.keys(logs)
    .filter((k) => k < dateKey)
    .sort()
    .reverse();
  for (const k of keys) {
    const d = logs[k];
    if (sessionIdOf(d) !== session.id || d?.lowEnergy) continue;
    const done = (d.exercises ?? []).filter((e) => e.sets?.some((s) => s.done));
    if (done.length < 2) continue;
    const ex = [...new Set(done.map((e) => e.exId))].map((exId) => {
      const planned = session.ex.find((e) => e.exId === exId);
      if (planned) return planned;
      const logged = done.find((e) => e.exId === exId);
      return withSets(isCore(exId) ? x(exId, "core", { reps: logged.targetReps }) : x(exId, "main"), dateKey, session.deload);
    });
    return { from: k, ex };
  }
  return null;
}

// The muscles a session is about, read from its name ("Upper: push" → chest, shoulders,
// triceps). Used to check that every angle of those muscles gets trained.
const FOCUS_WORDS = [
  ["quads", ["quads"]],
  ["hamstrings", ["hamstrings"]],
  ["glute", ["glutes"]],
  ["full leg", ["quads", "glutes", "hamstrings"]],
  ["push", ["chest", "frontDelts", "sideDelts", "triceps"]],
  ["pull", ["lats", "rearDelts", "biceps"]],
  ["back", ["lats", "traps"]],
  ["shoulders", ["frontDelts", "sideDelts", "rearDelts"]],
  ["arms", ["biceps", "triceps"]],
  ["chest", ["chest"]],
  ["core", ["abs", "obliques"]],
  ["biceps", ["biceps"]],
  ["triceps", ["triceps"]],
];
export function focusRegions(title = "") {
  const t = title.toLowerCase();
  const regions = new Set(FOCUS_WORDS.filter(([w]) => t.includes(w)).flatMap(([, r]) => r));
  return regions.size ? [...regions] : null;
}

export function prescribe(e, dateKey) {
  if (e.kind === "core") return { sets: e.sets ?? 2, reps: e.reps };
  const year = yearOf(dateKey);
  const month = monthsIn(dateKey);
  const iso = e.kind === "iso";
  if (year === 1) {
    if (month < 6) return { sets: 3, reps: "10-12" }; // started at 3 sets (no 2-set intro)
    return iso ? { sets: 3, reps: "12-15" } : { sets: 3, reps: "8-12", build: "build to 3-4 sets" };
  }
  return iso ? { sets: 3, reps: "12-20" } : { sets: 3, reps: "6-10" };
}

export const isDeload = (dateKey) => weekOf(dateKey) % 7 === 0;

// Short reminders for the day: deloads, prep windows, posing.
export function stageNotes(dateKey) {
  const year = yearOf(dateKey);
  const m = monthsIn(dateKey) % 12;
  const out = [];
  if (isDeload(dateKey)) out.push("Deload week: half the sets, same weights, so joints and hormones recover.");
  if (year === 3) {
    if (m < 4) out.push("Off-season push: bring up your weakest area.");
    else if (m < 10) out.push("Contest prep: training stays heavy; follow your coach's calories and cardio.");
    else out.push("Reverse diet: add calories back slowly, carbs first.");
  }
  if (year === 2 && m >= 6) out.push("Posing practice: 10 to 15 min, 3 times this week.");
  return out;
}

export const MACROS = [
  { key: "y1", phase: "Year 1 · Foundation (small deficit)", cal: "1,600", p: "140 g", f: "50 g", c: "145 g" },
  { key: "y2", phase: "Year 2 · Build (maintenance)", cal: "1,900–2,000", p: "140 g", f: "55–60 g", c: "205–220 g" },
  { key: "off", phase: "Off-season (small surplus)", cal: "2,000–2,200", p: "140 g", f: "60–65 g", c: "225–260 g" },
  { key: "prep", phase: "Contest prep (set by coach)", cal: "~1,700 → ~1,400", p: "140–150 g", f: "40–45 g", c: "110–175 g" },
  { key: "rev", phase: "Reverse diet (after a show)", cal: "+50–100 kcal a week", p: "140 g", f: "back to 55 g", c: "add carbs first" },
];

export function macroKey(dateKey) {
  const year = yearOf(dateKey);
  const m = monthsIn(dateKey) % 12;
  if (year === 1) return "y1";
  if (year === 2) return "y2";
  if (year === 3) return m < 4 ? "off" : m < 10 ? "prep" : "rev";
  return "off";
}

export const MACRO_RULES = [
  "Protein stays fixed; fat stays at 25 to 30% of calories (never below about 40 g); carbs move with the phase.",
  "Spread protein over 3 to 4 meals of 30 to 40 g.",
  "From Year 2, weigh in every 2 to 4 weeks. Gaining more than 0.25 to 0.5 kg a month? Cut 100 kcal from carbs.",
  "Creatine 3 to 5 g a day.",
];

export const MILESTONES = [
  {
    id: "m1",
    when: "End of Year 1 · Oct 2027",
    strength: "Hip thrust 95–135 lb, DB RDL 2 × 30 lb, lat pulldown 60 lb",
    other: "5 days a week is a habit; visible shape in glutes and shoulders",
  },
  {
    id: "m2",
    when: "End of Year 2 · Oct 2028",
    strength: "Hip thrust 185 lb, RDL 115 lb, lat pulldown 80 lb",
    other: "Coach hired; posing basics learned; first show picked",
  },
  { id: "m3", when: "End of Year 3 · Oct 2029", strength: "Keep strength through prep", other: "First show completed in Masters and Open" },
  {
    id: "m4",
    when: "End of Year 4 · Oct 2030",
    strength: "Keep adding to hip thrust and shoulder lifts",
    other: "Top 3 at provincials; qualified for Nationals",
  },
  { id: "m5", when: "End of Year 5 · Oct 2031", strength: "Personal bests in off-season", other: "Top 5 at Nationals or a pro qualifier" },
  { id: "m6", when: "End of Year 6 · Oct 2032", strength: "Peak physique", other: "IFBB Pro card" },
];

// Exercise names used by the old Bikini Pro Training app → library ids, for converting its log.
export const LEGACY_NAMES = {
  "Goblet squat": "goblet-squats",
  "DB split squat": "dumbbell-split-squats",
  "DB step-ups": "step-ups",
  "Single-leg DB calf raise": "one-leg-toe-raises",
  "Assisted dip": "assisted-dips",
  "DB bench press": "dumbbell-bench-press",
  "Seated DB shoulder press": "dumbbell-press",
  "DB lateral raise": "lateral-raises",
  "Cable triceps pushdown": "pushdowns",
  "Barbell hip thrust": "hip-thrusts",
  "Barbell hip thrust (pause reps)": "hip-thrusts",
  "DB Romanian deadlift": "dumbbell-romanian-deadlifts",
  "Cable pull-through": "cable-pull-throughs",
  "Cable hip abduction": "cable-hip-abductions",
  "Seated leg curl": "seated-leg-curls",
  "Assisted pull-up": "assisted-pull-ups",
  "One-arm DB row": "one-arm-dumbbell-rows",
  "Lat pulldown": "lat-pulldowns",
  "Cable face pull": "face-pulls",
  "DB bicep curl": "curls",
  "DB sumo squat": "dumbbell-sumo-squats",
  "DB walking lunges": "walking-lunges",
  "Cable kickback": "cable-back-kicks",
  "Cable hip adduction": "cable-adductions",
  "Standing DB calf raise": "standing-calf-raises",
  "Dead bugs": "dead-bug",
  "Glute bridge": "bridging",
  "Bird dogs": "bird-dog",
  "Side plank from knees": "side-plank",
  "Heel taps": "heel-taps",
  "Forearm plank from knees": "plank",
  "Barbell Romanian deadlift": "romanian-deadlifts",
  "Lying leg curl": "lying-leg-curls",
  "Standing DB overhead press": "dumbbell-press",
  "Chest-supported DB row": "chest-supported-rows",
  "Cable rear delt fly": "cable-rear-delt-flys",
  "Barbell squat (glute stance)": "squats",
  "Bulgarian split squat": "bulgarian-split-squats",
  "Arnold press": "arnold-press",
  "Incline DB press": "incline-dumbbell-press",
  "Cable lateral raise": "low-pulley-lateral-raises",
  "Cable overhead triceps extension": "cable-overhead-triceps-extensions",
  "DB deficit reverse lunge": "deficit-reverse-lunges",
  "45 degree back extension with plate": "back-extension",
  "Hip abduction machine": "seated-machine-hip-abductions",
  "Stomach vacuums": "stomach-vacuum",
  "Side plank": "side-plank",
  "Posing practice": "posing-practice",
  "Cable chest fly (high to low)": "cable-crossover-flys",
  "Machine chest fly": "pec-deck-flys",
};
