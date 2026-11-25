import { musclesFor } from "./muscles";

// For each muscle region: the angles that train it fully, each with exercises in order of
// preference. The plan step suggests the first exercise of every angle (skipping ones already
// picked) so a session covers the whole muscle; the person can switch any of them.
// `optional` angles are offered but unticked by default.

const a = (label, options, reps = "8-10", optional = false) => ({ label, options, reps, optional });

export const ANGLES = {
  chest: [
    a("Flat press · mid chest", ["bench-press", "dumbbell-bench-press", "push-ups"]),
    a("Incline · upper chest", ["incline-dumbbell-press", "incline-press"]),
    a("Dips / decline · lower chest", ["parallel-bar-dips", "assisted-dips", "decline-press"], "8-12"),
    a("Fly · stretch & squeeze", ["dumbbell-flys", "cable-crossover-flys", "pec-deck-flys", "incline-dumbbell-flys"], "12"),
    a("Pullover · rib cage & serratus", ["dumbbell-pullovers", "barbell-pullovers"], "12", true),
  ],
  lats: [
    a(
      "Vertical pull · width",
      ["chin-ups", "assisted-pull-ups", "lat-pulldowns", "reverse-chin-ups", "close-grip-lat-pulldowns", "back-lat-pulldowns"],
      "6-10",
    ),
    a("Horizontal row · thickness", ["bent-rows", "seated-rows", "chest-supported-rows", "t-bar-rows"]),
    a("Single-arm row · full stretch", ["one-arm-dumbbell-rows"], "10 / side"),
    a("Straight-arm · lat isolation", ["straight-arm-lat-pulldowns", "dumbbell-pullovers"], "12"),
  ],
  traps: [
    a("Shrug · upper traps", ["barbell-shrugs", "dumbbell-shrugs", "machine-shrugs"], "12"),
    a("Upright row · traps & delts", ["upright-rows", "upright-rows-back"], "10"),
    a("Row with squeeze · mid traps", ["seated-rows", "t-bar-rows"], "10", true),
  ],
  frontDelts: [
    a("Overhead press", ["front-press", "dumbbell-press", "arnold-press", "one-arm-dumbbell-press", "back-press"], "6-10"),
    a("Front raise", ["front-raises", "one-dumbbell-front-raises", "barbell-front-raises", "low-pulley-front-raises"], "12"),
  ],
  sideDelts: [
    a("Overhead press", ["dumbbell-press", "arnold-press", "front-press", "back-press"], "8-10"),
    a("Lateral raise", ["lateral-raises", "low-pulley-lateral-raises", "nautilus-lateral-raises"], "12-20"),
    a("Upright row", ["upright-rows"], "10"),
    a("Side-lying raise · lengthened", ["side-lying-lateral-raises"], "12", true),
  ],
  rearDelts: [
    a("Bent-over raise", ["bent-over-lateral-raises", "low-pulley-bent-over-lateral-raises"], "12-15"),
    a("Reverse fly / face pull", ["pec-deck-rear-delt", "cable-rear-delt-flys", "face-pulls"], "12-15"),
  ],
  biceps: [
    a("Standing curl · both heads", ["barbell-curls", "curls", "low-pulley-curls"]),
    a("Arms in front · short head", ["preacher-curls", "concentration-curls", "machine-curls"], "10-12"),
    a("Neutral grip · brachialis", ["hammer-curls", "reverse-curls"], "10-12"),
    a("Arms raised · peak", ["high-pulley-curls"], "12", true),
  ],
  triceps: [
    a(
      "Overhead · long head",
      [
        "seated-dumbbell-triceps-extensions",
        "cable-overhead-triceps-extensions",
        "one-arm-dumbbell-triceps-extensions",
        "seated-ez-bar-triceps-extensions",
      ],
      "10-12",
    ),
    a("Pushdown · outer heads", ["pushdowns", "reverse-pushdowns", "one-arm-reverse-pushdowns", "triceps-kickbacks"], "12"),
    a("Lying extension", ["triceps-extensions", "dumbbell-triceps-extensions"], "10"),
    a("Heavy press", ["close-grip-bench-press", "triceps-dips", "assisted-dips"], "8", true),
  ],
  forearms: [
    a("Wrist flexors", ["wrist-curls"], "15"),
    a("Wrist extensors", ["reverse-wrist-curls"], "15"),
    a("Brachioradialis", ["hammer-curls", "reverse-curls"], "10-12"),
  ],
  abs: [
    a("Anti-extension", ["plank", "ab-wheel-rollout"], "30-45 s"),
    a("Core control", ["dead-bug", "hollow-hold", "bird-dog"], "8 / side"),
  ],
  obliques: [
    a("Anti-rotation", ["pallof-press"], "10 / side"),
    a("Lateral hold", ["side-plank", "copenhagen-plank"], "30 s / side"),
    a("Rotation", ["cable-wood-chop", "landmine-180"], "10 / side"),
    a("Loaded carry", ["farmers-carry"], "30 m", true),
  ],
  lowerBack: [
    a(
      "Hip hinge",
      ["back-extension", "good-mornings", "stiff-legged-deadlifts", "romanian-deadlifts", "dumbbell-romanian-deadlifts"],
      "10-12",
    ),
    a("Stability", ["bird-dog"], "8 / side"),
  ],
  glutes: [
    a("Bridge · top squeeze", ["hip-thrusts", "bridging"], "10-15"),
    a("Hinge · stretch", [
      "romanian-deadlifts",
      "dumbbell-romanian-deadlifts",
      "single-leg-romanian-deadlifts",
      "cable-pull-throughs",
      "stiff-legged-deadlifts",
      "back-extension",
    ]),
    a(
      "Single leg",
      [
        "lunges",
        "bulgarian-split-squats",
        "b-stance-squats",
        "step-ups",
        "walking-lunges",
        "deficit-reverse-lunges",
        "dumbbell-split-squats",
      ],
      "10 / leg",
    ),
    a("Kickback · isolation", ["cable-back-kicks", "machine-hip-extensions", "floor-hip-extensions"], "12 / leg"),
  ],
  abductors: [
    a(
      "Hip abduction",
      ["seated-machine-hip-abductions", "cable-hip-abductions", "standing-machine-hip-abductions", "floor-hip-abductions"],
      "15",
    ),
    a("Lateral stability", ["side-plank"], "30 s / side", true),
  ],
  // The daily back-squat pyramid already covers the squat pattern, so quads lead with the
  // angles it misses; another squat is offered but unticked to avoid repeating it.
  quads: [
    a(
      "Single leg",
      [
        "lunges",
        "bulgarian-split-squats",
        "b-stance-squats",
        "dumbbell-split-squats",
        "step-ups",
        "walking-lunges",
        "deficit-reverse-lunges",
      ],
      "10 / leg",
    ),
    a("Knee extension · rectus femoris", ["leg-extensions"], "12-15"),
    a(
      "Extra squat · daily squat covers this",
      ["angled-leg-press", "hack-squats", "front-squats", "goblet-squats", "squats"],
      "10-12",
      true,
    ),
  ],
  adductors: [
    a("Adduction", ["machine-adductions", "cable-adductions"], "12-15"),
    a("Isometric", ["copenhagen-plank"], "20 s / side"),
    a("Wide stance", ["power-squats", "dumbbell-sumo-squats", "sumo-deadlifts"], "8", true),
  ],
  hamstrings: [
    a("Hip hinge · long", [
      "romanian-deadlifts",
      "dumbbell-romanian-deadlifts",
      "single-leg-romanian-deadlifts",
      "stiff-legged-deadlifts",
      "good-mornings",
    ]),
    a("Leg curl", ["lying-leg-curls", "standing-leg-curls"], "10-12"),
    a("Seated curl · lengthened", ["seated-leg-curls"], "10-12"),
  ],
  calves: [
    a("Straight knee · gastrocnemius", ["standing-calf-raises", "donkey-calf-raises", "one-leg-toe-raises"], "12-15"),
    a("Bent knee · soleus", ["seated-calf-raises", "seated-barbell-calf-raises"], "15"),
  ],
};

// Suggested exercises for the chosen regions: one per angle, skipping exercises already in
// `taken` (today's workout or an earlier region's pick). Returns rows the plan step renders.
export function suggestFor(regions, taken = []) {
  const used = new Set(taken);
  const rows = [];
  for (const region of regions) {
    (ANGLES[region] ?? []).forEach((angle, i) => {
      const pick = angle.options.find((id) => !used.has(id)) ?? null;
      if (pick) used.add(pick);
      rows.push({ key: `${region}:${i}`, region, angle, exId: pick, on: Boolean(pick) && !angle.optional });
    });
  }
  return rows;
}

// Angles a session leaves uncovered. Checks the session's focus muscles (`regions`, when
// given; otherwise the main muscle of at least `minHits` of its exercises) against their
// non-optional angles, and suggests the first exercise for each angle none of `exIds` covers.
// Exercises that need a cable stack, a machine or a barbell (judged from the exercise id).
const GYM_ONLY =
  /cable|pulley|machine|pec-deck|pulldown|barbell|bench-press|front-press|back-press|incline-press|decline-press|hip-thrusts|pallof|leg-press|hack|t-bar|landmine|smith|bent-rows|leg-curls|leg-extensions|adductions|dips|chin-ups|pull-ups|shrugs$/;
export const needsGym = (exId) => GYM_ONLY.test(exId) && !/^dumbbell|^incline-dumbbell|^one-arm-dumbbell/.test(exId);

// `avoid` are exercises never suggested (e.g. ones the person just unticked); `matOnly`
// keeps suggestions to dumbbell and body-weight exercises (for mat days).
export function missingAngles(exIds, { regions: focus = null, minHits = 2, max = 4, avoid = [], matOnly = false } = {}) {
  const hits = {};
  for (const id of exIds) for (const r of musclesFor(id).primary) hits[r] = (hits[r] ?? 0) + 1;
  const have = new Set(exIds);
  const out = [];
  const regions = Object.entries(hits)
    .filter(([r, n]) => ANGLES[r] && (focus ? focus.includes(r) : n >= minHits))
    .sort((x, y) => y[1] - x[1]);
  for (const [region] of regions) {
    for (const angle of ANGLES[region]) {
      if (angle.optional || angle.options.some((id) => have.has(id))) continue;
      const exId = angle.options.find((id) => !have.has(id) && !avoid.includes(id) && !(matOnly && needsGym(id)));
      if (!exId) continue;
      have.add(exId);
      out.push({ key: `${region}:${angle.label}`, region, angle, exId });
    }
  }
  return out.slice(0, max);
}
